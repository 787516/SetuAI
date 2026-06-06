import React, { useState, useEffect } from "react";
import { onEventReceived, offEvent } from "../services/socket";
import { eventsAPI } from "../services/api";
import {
    FaThermometerHalf,
    FaHeartbeat,
    FaBroadcastTower,
} from "react-icons/fa";
import { MdVibration } from "react-icons/md";

export default function EventFeed() {
    const [events, setEvents] = useState([]);
    const [maxEvents] = useState(100);

    const loadEvents = async () => {
        try {
            const response = await eventsAPI.getEvents({
                limit: 100,
            });

            setEvents(response.data.data || []);
        } catch (error) {
            console.error("Failed to load events:", error);
        }
    };

    useEffect(() => {
        loadEvents();

        const handleEventReceived = (event) => {
            setEvents((prevEvents) => {
                const newEvents = [event, ...prevEvents];
                return newEvents.slice(0, maxEvents);
            });
        };

        onEventReceived(handleEventReceived);

        return () => {
            offEvent("event_received", handleEventReceived);
        };
    }, [maxEvents]);

    const formatTimestamp = (timestamp) => {
        if (typeof timestamp === "number") {
            return new Date(timestamp * 1000).toLocaleTimeString();
        }
        return new Date(timestamp).toLocaleTimeString();
    };

    const getEventColor = (type) => {
        switch (type) {
            case "temperature":
                return "bg-orange-100 text-orange-800 border-orange-200";

            case "vibration":
                return "bg-purple-100 text-purple-800 border-purple-200";

            case "heartbeat":
                return "bg-green-100 text-green-800 border-green-200";

            default:
                return "bg-gray-100 text-gray-800 border-gray-200";
        }
    };

    const getEventIcon = (type) => {
        switch (type) {
            case "temperature":
                return (
                    <FaThermometerHalf className="text-orange-500 text-xl" />
                );

            case "vibration":
                return <MdVibration className="text-purple-500 text-xl" />;

            case "heartbeat":
                return <FaHeartbeat className="text-green-500 text-xl" />;

            default:
                return <FaBroadcastTower className="text-gray-500 text-xl" />;
        }
    };

    const getEventLabel = (type) => {
        switch (type) {
            case "temperature":
                return "Temperature";

            case "vibration":
                return "Vibration";

            case "heartbeat":
                return "Heartbeat";

            default:
                return type;
        }
    };

    const getUnit = (type) => {
        switch (type) {
            case "temperature":
                return "°C";

            case "vibration":
                return "m/s²";

            case "heartbeat":
                return "BPM";

            default:
                return "";
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">
                    Live Event Feed
                </h2>

                <span className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-600">
                    {events.length} event
                    {events.length !== 1 ? "s" : ""} shown
                </span>
            </div>

            {events.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <FaBroadcastTower className="text-4xl mb-3 text-gray-300" />
                    <p>Waiting for events...</p>
                </div>
            ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                    {events.map((event, index) => (
                        <div
                            key={`${event.deviceId}-${event.timestamp}-${index}`}
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200"
                        >
                            {/* Left Section */}
                            <div className="flex items-center gap-4 flex-1">
                                <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center shadow-sm">
                                    {getEventIcon(event.type)}
                                </div>

                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-gray-800">
                                            {event.deviceId}
                                        </span>

                                        <span
                                            className={`px-2 py-1 text-xs font-medium rounded-full border ${getEventColor(
                                                event.type
                                            )}`}
                                        >
                                            {getEventLabel(event.type)}
                                        </span>
                                    </div>

                                    <div className="text-sm text-gray-500 mt-1">
                                        {formatTimestamp(event.timestamp)}
                                    </div>
                                </div>
                            </div>

                            {/* Right Section */}
                            <div className="text-right">
                                <div className="text-xl font-bold text-gray-800">
                                    {Number(event.value).toFixed(2)}
                                </div>

                                <div className="text-xs text-gray-500">
                                    {getUnit(event.type)}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )} 
        </div>
    );
} 