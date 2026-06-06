import React, { useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import { initSocket } from './services/socket';

/**
 * Main App Component
 */

export default function App() {
    useEffect(() => {
        // Initialize Socket.IO connection
        initSocket();
    }, []);

    return (
        <div className="app">
            <Dashboard />
        </div>
    );
}
