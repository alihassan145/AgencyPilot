const Lead = require("../models/Lead");
const User = require("../models/User");
const Client = require("../models/Client");
const { asyncHandler } = require("../utils/asyncHandler");
const { buildScopeQuery } = require("../middleware/permissions");
const leadNotificationService = require("../services/leadNotification.service");

// @desc    Get all leads
// @route   GET /api/leads
// @access  Private
const getLeads = asyncHandler(async (req, res) => {
  const {
    status,
    assignedTo,
    source,
    priority,
    startDate,
    endDate,
    search,
    page = 1,
    limit = 10,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = req.query;

  // Build base query with scope filtering
  const scopeQuery = buildScopeQuery(req.user, "leads");
  let query = { ...scopeQuery, isActive: true };

  // Apply filters
  if (status) query.status = status;
  if (assignedTo) query.assignedTo = assignedTo;
  if (source) query.source = source;
  if (priority) query.priority = priority;

  // Date range filter
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  // Search filter
  if (search) {
    query.$or = [
      { companyName: { $regex: search, $options: "i" } },
      { contactPerson: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }

  // Calculate pagination
  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === "desc" ? -1 : 1 };

  // Execute query
  const leads = await Lead.find(query)
    .populate("assignedTo", "name email")
    .populate("convertedToClient", "companyName")
    .populate("createdBy", "name")
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Lead.countDocuments(query);

  res.json({
    success: true,
    data: leads,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// @desc    Get single lead
// @route   GET /api/leads/:id
// @access  Private
const getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id)
    .populate("assignedTo", "name email")
    .populate("convertedToClient", "companyName contactPerson")
    .populate("createdBy", "name")
    .populate("notes.createdBy", "name");

  if (!lead) {
    return res.status(404).json({
      success: false,
      message: "Lead not found",
    });
  }

  // Check access permissions
  const scopeQuery = buildScopeQuery(req.user, "leads");
  const hasAccess = await Lead.findOne({ _id: lead._id, ...scopeQuery });

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  res.json({
    success: true,
    data: lead,
  });
});

// @desc    Create new lead
// @route   POST /api/leads
// @access  Private
const createLead = asyncHandler(async (req, res) => {
  const {
    companyName,
    contactPerson,
    email,
    phone,
    source,
    assignedTo,
    priority,
    followUpDate,
    estimatedValue,
    notes,
  } = req.body;

  // Validate assigned user exists and is accessible
  const assignedUser = await User.findById(assignedTo);
  if (!assignedUser) {
    return res.status(400).json({
      success: false,
      message: "Assigned user not found",
    });
  }

  const leadData = {
    companyName,
    contactPerson,
    email,
    phone,
    source,
    assignedTo,
    priority,
    followUpDate,
    estimatedValue,
    createdBy: req.user._id,
  };

  // Add initial note if provided
  if (notes) {
    leadData.notes = [
      {
        content: notes,
        createdBy: req.user._id,
      },
    ];
  }

  const lead = await Lead.create(leadData);

  await lead.populate("assignedTo", "name email");
  await lead.populate("createdBy", "name");

  // Send assignment notification if assigned to someone other than creator
  if (assignedTo && assignedTo !== req.user._id.toString()) {
    try {
      await leadNotificationService.createAssignmentNotification(
        lead._id,
        assignedTo,
        req.user._id
      );
    } catch (notificationError) {
      console.error(
        "Failed to send assignment notification:",
        notificationError
      );
      // Don't fail the lead creation if notification fails
    }
  }

  res.status(201).json({
    success: true,
    data: lead,
  });
});

// @desc    Update lead
// @route   PUT /api/leads/:id
// @access  Private
const updateLead = asyncHandler(async (req, res) => {
  let lead = await Lead.findById(req.params.id);

  if (!lead) {
    return res.status(404).json({
      success: false,
      message: "Lead not found",
    });
  }

  // Check access permissions
  const scopeQuery = buildScopeQuery(req.user, "leads");
  const hasAccess = await Lead.findOne({ _id: lead._id, ...scopeQuery });

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  const {
    companyName,
    contactPerson,
    email,
    phone,
    source,
    assignedTo,
    priority,
    followUpDate,
    estimatedValue,
    status,
    lostReason,
  } = req.body;

  // Validate assigned user if being changed
  if (assignedTo && assignedTo !== lead.assignedTo.toString()) {
    const assignedUser = await User.findById(assignedTo);
    if (!assignedUser) {
      return res.status(400).json({
        success: false,
        message: "Assigned user not found",
      });
    }
  }

  // Track changes for notifications
  const oldStatus = lead.status;
  const oldAssignedTo = lead.assignedTo?.toString();

  // Update fields
  if (companyName !== undefined) lead.companyName = companyName;
  if (contactPerson !== undefined) lead.contactPerson = contactPerson;
  if (email !== undefined) lead.email = email;
  if (phone !== undefined) lead.phone = phone;
  if (source !== undefined) lead.source = source;
  if (assignedTo !== undefined) lead.assignedTo = assignedTo;
  if (priority !== undefined) lead.priority = priority;
  if (followUpDate !== undefined) lead.followUpDate = followUpDate;
  if (estimatedValue !== undefined) lead.estimatedValue = estimatedValue;
  if (status !== undefined) lead.status = status;
  if (lostReason !== undefined) lead.lostReason = lostReason;

  await lead.save();

  // Send notifications for changes
  try {
    // Status change notification
    if (status !== undefined && status !== oldStatus) {
      await leadNotificationService.createStatusChangeNotification(
        lead._id,
        oldStatus,
        status,
        req.user._id
      );
    }

    // Assignment change notification
    if (assignedTo !== undefined && assignedTo !== oldAssignedTo) {
      await leadNotificationService.createAssignmentNotification(
        lead._id,
        assignedTo,
        req.user._id
      );
    }
  } catch (notificationError) {
    console.error("Failed to send update notifications:", notificationError);
    // Don't fail the update if notification fails
  }

  await lead.populate("assignedTo", "name email");
  await lead.populate("convertedToClient", "companyName");
  await lead.populate("createdBy", "name");

  res.json({
    success: true,
    data: lead,
  });
});

// @desc    Delete lead
// @route   DELETE /api/leads/:id
// @access  Private
const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);

  if (!lead) {
    return res.status(404).json({
      success: false,
      message: "Lead not found",
    });
  }

  // Check access permissions
  const scopeQuery = buildScopeQuery(req.user, "leads");
  const hasAccess = await Lead.findOne({ _id: lead._id, ...scopeQuery });

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  // Soft delete
  lead.isActive = false;
  await lead.save();

  res.json({
    success: true,
    message: "Lead deleted successfully",
  });
});

// @desc    Add note to lead
// @route   POST /api/leads/:id/notes
// @access  Private
const addNote = asyncHandler(async (req, res) => {
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({
      success: false,
      message: "Note content is required",
    });
  }

  const lead = await Lead.findById(req.params.id);

  if (!lead) {
    return res.status(404).json({
      success: false,
      message: "Lead not found",
    });
  }

  // Check access permissions
  const scopeQuery = buildScopeQuery(req.user, "leads");
  const hasAccess = await Lead.findOne({ _id: lead._id, ...scopeQuery });

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  lead.notes.push({
    content,
    createdBy: req.user._id,
  });

  await lead.save();
  await lead.populate("notes.createdBy", "name");

  res.json({
    success: true,
    data: lead.notes[lead.notes.length - 1],
  });
});

// @desc    Convert lead to client
// @route   POST /api/leads/:id/convert
// @access  Private
const convertLead = asyncHandler(async (req, res) => {
  const { clientData } = req.body;

  const lead = await Lead.findById(req.params.id);

  if (!lead) {
    return res.status(404).json({
      success: false,
      message: "Lead not found",
    });
  }

  // Check access permissions
  const scopeQuery = buildScopeQuery(req.user, "leads");
  const hasAccess = await Lead.findOne({ _id: lead._id, ...scopeQuery });

  if (!hasAccess) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  if (lead.status === "converted") {
    return res.status(400).json({
      success: false,
      message: "Lead is already converted",
    });
  }

  // Create client from lead data
  const client = await Client.create({
    companyName: clientData?.companyName || lead.companyName,
    contactPerson: clientData?.contactPerson || lead.contactPerson,
    email: clientData?.email || lead.email,
    mobile: clientData?.mobile || lead.phone,
    address: clientData?.address || "",
    plan: clientData?.plan || "Basic",
    startDate: clientData?.startDate || new Date(),
    expiryDate:
      clientData?.expiryDate ||
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
    price: clientData?.price || lead.estimatedValue || 0,
    createdBy: req.user._id,
  });

  // Update lead status
  lead.status = "converted";
  lead.convertedToClient = client._id;
  lead.convertedAt = new Date();

  // Add conversion note
  lead.notes.push({
    content: `Lead converted to client: ${client.companyName}`,
    createdBy: req.user._id,
  });

  await lead.save();

  await lead.populate("convertedToClient", "companyName contactPerson");

  // Send conversion notification
  try {
    await leadNotificationService.createConversionNotification(
      lead._id,
      client._id,
      req.user._id
    );
  } catch (notificationError) {
    console.error("Failed to send conversion notification:", notificationError);
    // Don't fail the conversion if notification fails
  }

  res.json({
    success: true,
    data: {
      lead,
      client,
    },
  });
});

// @desc    Get leads statistics
// @route   GET /api/leads/stats
// @access  Private
const getLeadsStats = asyncHandler(async (req, res) => {
  const scopeQuery = buildScopeQuery(req.user, "leads");
  const baseQuery = { ...scopeQuery, isActive: true };

  const stats = await Lead.aggregate([
    { $match: baseQuery },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalValue: { $sum: "$estimatedValue" },
      },
    },
  ]);

  const totalLeads = await Lead.countDocuments(baseQuery);
  const convertedLeads = await Lead.countDocuments({
    ...baseQuery,
    status: "converted",
  });
  const conversionRate =
    totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(2) : 0;

  // Get leads by source
  const sourceStats = await Lead.aggregate([
    { $match: baseQuery },
    {
      $group: {
        _id: "$source",
        count: { $sum: 1 },
      },
    },
  ]);

  res.json({
    success: true,
    data: {
      statusStats: stats,
      sourceStats,
      totalLeads,
      convertedLeads,
      conversionRate: parseFloat(conversionRate),
    },
  });
});

module.exports = {
  getLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  addNote,
  convertLead,
  getLeadsStats,
};
