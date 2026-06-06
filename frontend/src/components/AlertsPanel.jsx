import React, { useState, useEffect } from 'react';
import { onAlertCreated, offEvent } from '../services/socket';
import { alertsAPI } from '../services/api';

export default function AlertsPanel() {
    const [alerts, setAlerts] = useState([]);
    const [maxAlerts] = useState(50);
    const [stats, setStats] = useState({ unresolved: 0, total: 0 });

    const normalizeAlert = (alert) => ({
        alertId: alert.alertId || alert._id,
        deviceId: alert.deviceId,
        ruleTriggered: alert.ruleTriggered,
        message: alert.message,
        severity: alert.severity || 'low',
        timestamp: alert.timestamp || alert.createdAt || alert.updatedAt,
        isResolved: alert.isResolved || false,
    });

    useEffect(() => {
        // Load initial alerts
        loadAlerts();

        // Subscribe to new alerts
        const handleAlertCreated = (alert) => {
            const normalizedAlert = normalizeAlert(alert);
            setAlerts((prevAlerts) => {
                const newAlerts = [normalizedAlert, ...prevAlerts];
                return newAlerts.slice(0, maxAlerts);
            });
        };

        onAlertCreated(handleAlertCreated);

        // Load stats periodically
        const statsInterval = setInterval(loadStats, 5000);

        // Cleanup
        return () => {
            offEvent('alert_created', handleAlertCreated);
            clearInterval(statsInterval);
        };
    }, [maxAlerts]);

    const loadAlerts = async () => {
        try {
            const response = await alertsAPI.getAlerts({
                limit: maxAlerts,
                isResolved: false,
            });
            const alertsFromApi = response.data.data || [];
            setAlerts(alertsFromApi.map(normalizeAlert));
        } catch (error) {
            console.error('Failed to load alerts:', error);
        }
    };

    const loadStats = async () => {
        try {
            const response = await alertsAPI.getAlertStats();
            setStats({
                unresolved: response.data.data.unresolved,
                total: response.data.data.total,
            });
        } catch (error) {
            console.error('Failed to load alert stats:', error);
        }
    };

    const handleResolveAlert = async (alertId) => {
        try {
            await alertsAPI.resolveAlert(alertId);
            setAlerts((prevAlerts) =>
                prevAlerts.filter((alert) => alert.alertId !== alertId),
            );
            loadStats();
        } catch (error) {
            console.error('Failed to resolve alert:', error);
        }
    };

    const formatTimestamp = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString();
    };

    const getSeverityColor = (severity) => {
        switch (severity) {
            case 'critical':
                return 'bg-red-100 text-red-800 border-red-300';
            case 'high':
                return 'bg-orange-100 text-orange-800 border-orange-300';
            case 'medium':
                return 'bg-yellow-100 text-yellow-800 border-yellow-300';
            case 'low':
                return 'bg-blue-100 text-blue-800 border-blue-300';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-300';
        }
    };

    const getSeverityBadge = (severity) => {
        switch (severity) {
            case 'critical':
                return 'CRITICAL';
            case 'high':
                return 'HIGH';
            case 'medium':
                return 'MEDIUM';
            case 'low':
                return 'LOW';
            default:
                return 'UNKNOWN';
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Alerts</h2>
                <div className="flex gap-4">
                    <div className="text-center">
                        <div className="text-2xl font-bold text-red-600">{stats.unresolved}</div>
                        <div className="text-xs text-gray-600">Active</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-gray-600">{stats.total}</div>
                        <div className="text-xs text-gray-600">Total</div>
                    </div>
                </div>
            </div>

            {alerts.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <p>✓ No active alerts</p>
                </div>
            ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {alerts.map((alert) => (
                        <div
                            key={alert.alertId}
                            className={`p-4 border-l-4 rounded ${getSeverityColor(alert.severity)}`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xl">{getSeverityBadge(alert.severity)}</span>
                                        <h3 className="font-bold text-sm">
                                            {alert.ruleTriggered}
                                        </h3>
                                    </div>
                                    <p className="text-sm mb-2">{alert.message}</p>
                                    <div className="flex gap-4 text-xs">
                                        <span>Device: {alert.deviceId}</span>
                                        <span>Time: {formatTimestamp(alert.timestamp)}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleResolveAlert(alert.alertId)}
                                    className="ml-3 px-3 py-1 bg-green-500 hover:bg-green-600 text-white text-xs rounded font-medium transition"
                                >
                                    Resolve
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
