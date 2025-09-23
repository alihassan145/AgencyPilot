import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";
import api from "../api/client";

const PerformanceMonitor = () => {
  const { hasPerm } = usePermissions();
  const [cacheStats, setCacheStats] = useState(null);
  const [dbStats, setDbStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check if user has permission to view performance data
  if (!hasPerm("settings-view")) {
    return null;
  }

  const fetchCacheStats = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/cache/stats");
      setCacheStats(data);
    } catch (err) {
      setError("Failed to fetch cache statistics");
      console.error("Cache stats error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDatabaseStats = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/database/performance");
      setDbStats(data);
    } catch (err) {
      setError("Failed to fetch database statistics");
      console.error("Database stats error:", err);
    } finally {
      setLoading(false);
    }
  };

  const warmUpCache = async () => {
    try {
      setLoading(true);
      await api.post("/cache/warm-up");
      // Refresh stats after warm-up
      await fetchCacheStats();
    } catch (err) {
      setError("Failed to warm up cache");
      console.error("Cache warm-up error:", err);
    } finally {
      setLoading(false);
    }
  };

  const clearCache = async () => {
    if (
      !window.confirm(
        "Are you sure you want to clear all cache? This may temporarily slow down the application."
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      await api.delete("/cache/clear");
      await fetchCacheStats();
    } catch (err) {
      setError("Failed to clear cache");
      console.error("Cache clear error:", err);
    } finally {
      setLoading(false);
    }
  };

  const optimizeIndexes = async () => {
    if (!hasPerm("settings-manage-permissions")) {
      return;
    }

    try {
      setLoading(true);
      await api.post("/database/optimize-indexes");
      await fetchDatabaseStats();
    } catch (err) {
      setError("Failed to optimize database indexes");
      console.error("Index optimization error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCacheStats();
    fetchDatabaseStats();

    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchCacheStats();
      fetchDatabaseStats();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getPerformanceColor = (value, thresholds) => {
    if (value >= thresholds.good) return "text-green-600";
    if (value >= thresholds.warning) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          Performance Monitor
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={fetchCacheStats}
            disabled={loading}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm hover:bg-blue-200 disabled:opacity-50"
          >
            Refresh
          </button>
          {hasPerm("settings-manage-permissions") && (
            <>
              <button
                onClick={warmUpCache}
                disabled={loading}
                className="px-3 py-1 bg-green-100 text-green-700 rounded text-sm hover:bg-green-200 disabled:opacity-50"
              >
                Warm Cache
              </button>
              <button
                onClick={clearCache}
                disabled={loading}
                className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200 disabled:opacity-50"
              >
                Clear Cache
              </button>
              <button
                onClick={optimizeIndexes}
                disabled={loading}
                className="px-3 py-1 bg-purple-100 text-purple-700 rounded text-sm hover:bg-purple-200 disabled:opacity-50"
              >
                Optimize DB
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
          <p className="text-red-800 text-sm">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-red-600 text-xs underline mt-1"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cache Statistics */}
        <div className="border rounded-lg p-4">
          <h3 className="font-medium text-gray-900 mb-3">Cache Performance</h3>
          {cacheStats ? (
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Hit Rate:</span>
                <span
                  className={`text-sm font-medium ${getPerformanceColor(
                    parseFloat(cacheStats.hitRate),
                    { good: 80, warning: 60 }
                  )}`}
                >
                  {cacheStats.hitRate}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Hits:</span>
                <span className="text-sm font-medium">
                  {cacheStats.hits?.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Misses:</span>
                <span className="text-sm font-medium">
                  {cacheStats.misses?.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Redis Connected:</span>
                <span
                  className={`text-sm font-medium ${
                    cacheStats.useRedis ? "text-green-600" : "text-yellow-600"
                  }`}
                >
                  {cacheStats.useRedis ? "Yes" : "In-Memory Only"}
                </span>
              </div>
              {cacheStats.redisKeyCount && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Redis Keys:</span>
                  <span className="text-sm font-medium">
                    {cacheStats.redisKeyCount.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">In-Memory Keys:</span>
                <span className="text-sm font-medium">
                  {cacheStats.inMemorySize}
                </span>
              </div>
            </div>
          ) : (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-4 bg-gray-200 rounded"></div>
              ))}
            </div>
          )}
        </div>

        {/* Database Statistics */}
        <div className="border rounded-lg p-4">
          <h3 className="font-medium text-gray-900 mb-3">
            Database Performance
          </h3>
          {dbStats ? (
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Collections:</span>
                <span className="text-sm font-medium">
                  {dbStats.collections}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Data Size:</span>
                <span className="text-sm font-medium">
                  {formatBytes(dbStats.dataSize)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Index Size:</span>
                <span className="text-sm font-medium">
                  {formatBytes(dbStats.indexSize)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Storage Size:</span>
                <span className="text-sm font-medium">
                  {formatBytes(dbStats.storageSize)}
                </span>
              </div>
              {dbStats.connections && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Connections:</span>
                  <span className="text-sm font-medium">
                    {dbStats.connections.current}/
                    {dbStats.connections.available}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Indexes Created:</span>
                <span
                  className={`text-sm font-medium ${
                    dbStats.indexesCreated
                      ? "text-green-600"
                      : "text-yellow-600"
                  }`}
                >
                  {dbStats.indexesCreated ? "Yes" : "No"}
                </span>
              </div>
            </div>
          ) : (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-4 bg-gray-200 rounded"></div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Performance Tips */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">Performance Tips</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Cache hit rate above 80% is excellent</li>
          <li>• Redis provides better performance than in-memory cache</li>
          <li>
            • Database indexes should be created for optimal query performance
          </li>
          <li>• Regular cache warm-up improves user experience</li>
          {hasPerm("settings-manage-permissions") && (
            <li>
              • Clean up old audit logs periodically to maintain performance
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default PerformanceMonitor;
