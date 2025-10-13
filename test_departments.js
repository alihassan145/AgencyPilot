const axios = require("axios");

const BASE_URL = "http://localhost:5001/api";

async function testDepartments() {
  try {
    // Login as admin
    console.log("Logging in as admin...");
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: "admin@digitali.local",
      password: "Admin@123456",
    });

    const token = loginResponse.data.token;
    console.log("Login successful!");

    // Test departments API
    console.log("\nFetching departments...");
    const departmentsResponse = await axios.get(`${BASE_URL}/departments`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log("Departments found:", departmentsResponse.data.length);
    departmentsResponse.data.forEach((dept) => {
      console.log(
        `- ${dept.name}: ${dept.description || "No description"} (${
          dept.userCount || 0
        } users)`
      );
    });

    // Test creating a new department
    console.log("\nCreating a new test department...");
    const newDeptResponse = await axios.post(
      `${BASE_URL}/departments`,
      {
        name: "Test Department",
        description: "A test department for validation",
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("New department created:", newDeptResponse.data.name);

    // Test updating the department
    console.log("\nUpdating the test department...");
    const updateResponse = await axios.patch(
      `${BASE_URL}/departments/${newDeptResponse.data._id}`,
      {
        description: "Updated test department description",
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("Department updated:", updateResponse.data.description);

    // Test deleting the department
    console.log("\nDeleting the test department...");
    await axios.delete(`${BASE_URL}/departments/${newDeptResponse.data._id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log("Test department deleted successfully!");

    console.log("\n✅ All department API tests passed!");
  } catch (error) {
    console.error("❌ Test failed:", error.response?.data || error.message);
  }
}

testDepartments();
