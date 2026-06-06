import React, { useState } from 'react';
import EventFeed from '../components/EventFeed';
import AlertsPanel from '../components/AlertsPanel';
import RuleForm from '../components/RuleForm';

export default function Dashboard() {
    const [activeTab, setActiveTab] = useState('events');

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
                <div className="max-w-7xl mx-auto px-4 py-6">
                    <h1 className="text-4xl font-bold">Edge Event Processing Engine</h1>
                    <p className="text-blue-100 mt-2">Real-time IoT Event Monitoring & Processing</p>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 py-8">
                {/* Tab Navigation */}
                <div className="flex gap-2 mb-6 border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab('events')}
                        className={`px-6 py-3 font-semibold transition ${activeTab === 'events'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        Live Events
                    </button>
                    <button
                        onClick={() => setActiveTab('alerts')}
                        className={`px-6 py-3 font-semibold transition ${activeTab === 'alerts'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        Alerts
                    </button>
                    <button
                        onClick={() => setActiveTab('rules')}
                        className={`px-6 py-3 font-semibold transition ${activeTab === 'rules'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        Rules
                    </button>
                </div>

                {/* Tab Content */}
                <div>
                    {activeTab === 'events' && (
                        <div className="space-y-6">
                            <EventFeed />
                        </div>
                    )}

                    {activeTab === 'alerts' && (
                        <div className="space-y-6">
                            <AlertsPanel />
                        </div>
                    )}

                    {activeTab === 'rules' && (
                        <div className="space-y-6">
                            <RuleForm />
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="bg-gray-800 text-gray-400 mt-12 py-6">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p>© 2024 Edge Event Processing Engine. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
