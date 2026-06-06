import React, { useState, useEffect } from 'react';
import { rulesAPI } from '../services/api';

export default function RuleForm({ onRuleCreated }) {
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editingRuleId, setEditingRuleId] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        ruleType: 'temperature',
        threshold: 70,
        consecutiveReadings: 3,
        timeWindow: 10,
        description: '',
    });

    useEffect(() => {
        loadRules();
    }, []);

    const loadRules = async () => {
        try {
            setLoading(true);
            const response = await rulesAPI.getRules();
            setRules(response.data.data);
            setError(null);
        } catch (err) {
            console.error('Failed to load rules:', err);
            setError('Failed to load rules');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (editingRuleId) {
                // Update existing rule
                await rulesAPI.updateRule(editingRuleId, formData);
            } else {
                // Create new rule
                await rulesAPI.createRule(formData);
            }

            // Reset form
            setFormData({
                name: '',
                ruleType: 'temperature',
                threshold: 70,
                consecutiveReadings: 3,
                timeWindow: 10,
                description: '',
            });
            setEditingRuleId(null);

            // Reload rules
            await loadRules();
            if (onRuleCreated) onRuleCreated();
        } catch (err) {
            console.error('Failed to save rule:', err);
            setError(err.response?.data?.error || 'Failed to save rule');
        } finally {
            setLoading(false);
        }
    };

    const handleEditRule = (rule) => {
        setFormData(rule);
        setEditingRuleId(rule._id);
    };

    const handleDeleteRule = async (id) => {
        if (window.confirm('Are you sure you want to delete this rule?')) {
            try {
                setLoading(true);
                await rulesAPI.deleteRule(id);
                await loadRules();
            } catch (err) {
                console.error('Failed to delete rule:', err);
                setError('Failed to delete rule');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleCancel = () => {
        setFormData({
            name: '',
            ruleType: 'temperature',
            threshold: 70,
            consecutiveReadings: 3,
            timeWindow: 10,
            description: '',
        });
        setEditingRuleId(null);
        setError(null);
    };

    return (
        <div className="space-y-6">
            {/* Rule Form */}
            <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    {editingRuleId ? 'Edit Rule' : 'Create Rule'}
                </h2>

                {error && (
                    <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Rule Name
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="e.g., High Temperature Alert"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Rule Type
                            </label>
                            <select
                                name="ruleType"
                                value={formData.ruleType}
                                onChange={handleInputChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="temperature">Temperature</option>
                                <option value="vibration">Vibration</option>
                                <option value="heartbeat">Heartbeat</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Threshold Value
                            </label>
                            <input
                                type="number"
                                name="threshold"
                                value={formData.threshold}
                                onChange={handleInputChange}
                                step="0.1"
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Consecutive Readings
                            </label>
                            <input
                                type="number"
                                name="consecutiveReadings"
                                value={formData.consecutiveReadings}
                                onChange={handleInputChange}
                                min="1"
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Time Window (seconds)
                            </label>
                            <input
                                type="number"
                                name="timeWindow"
                                value={formData.timeWindow}
                                onChange={handleInputChange}
                                min="1"
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleInputChange}
                            rows="2"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Optional description"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-md transition disabled:opacity-50"
                        >
                            {loading ? 'Saving...' : editingRuleId ? 'Update Rule' : 'Create Rule'}
                        </button>
                        {editingRuleId && (
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={loading}
                                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium rounded-md transition"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Rules List */}
            <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    Active Rules ({rules.length})
                </h2>

                {rules.length === 0 ? (
                    <p className="text-gray-600">No rules created yet</p>
                ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {rules.map(rule => (
                            <div
                                key={rule._id}
                                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-bold text-gray-800">{rule.name}</h3>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {rule.description}
                                        </p>
                                        <div className="flex gap-4 text-xs text-gray-600 mt-2">
                                            <span>Type: {rule.ruleType}</span>
                                            <span>Threshold: {rule.threshold}</span>
                                            <span>Readings: {rule.consecutiveReadings}</span>
                                            <span>Window: {rule.timeWindow}s</span>
                                            <span className={rule.isActive ? 'text-green-600' : 'text-red-600'}>
                                                {rule.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEditRule(rule)}
                                            className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs rounded transition"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDeleteRule(rule._id)}
                                            className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-xs rounded transition"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
