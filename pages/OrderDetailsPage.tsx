import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import type { PrintJob } from '../types';

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const statusColors: Record<string, string> = {
        'pending_acceptance': 'bg-gray-500',
        'accepted': 'bg-blue-500',
        'printed': 'bg-purple-500',
        'shipped': 'bg-yellow-500',
        'delivered': 'bg-green-500',
        'cancelled': 'bg-red-500',
    };

    const statusLabels: Record<string, string> = {
        'pending_acceptance': 'Pending',
        'accepted': 'Accepted',
        'printed': 'Printed',
        'shipped': 'Shipped',
        'delivered': 'Delivered',
        'cancelled': 'Cancelled',
    };

    return (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColors[status] || 'bg-gray-500'} text-white`}>
            {statusLabels[status] || status}
        </span>
    );
};

const StatusTimelineItem: React.FC<{
    status: string;
    timestamp: string | null;
    isActive: boolean;
    isCompleted: boolean;
}> = ({ status, timestamp, isActive, isCompleted }) => {
    const statusLabels: Record<string, string> = {
        'pending_acceptance': 'Pending Acceptance',
        'accepted': 'Accepted',
        'printed': 'Printed',
        'shipped': 'Shipped',
        'delivered': 'Delivered',
    };

    return (
        <div className="flex items-start gap-4">
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                isCompleted ? 'bg-green-500' : isActive ? 'bg-blue-500' : 'bg-gray-600'
            }`}>
                {isCompleted ? (
                    <Icons.Check className="h-5 w-5 text-white" />
                ) : isActive ? (
                    <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                ) : (
                    <div className="w-3 h-3 bg-gray-300 rounded-full" />
                )}
            </div>
            <div className="flex-1 pb-8">
                <p className={`font-semibold ${isCompleted || isActive ? 'text-white' : 'text-gray-400'}`}>
                    {statusLabels[status] || status}
                </p>
                {timestamp && (
                    <p className="text-sm text-gray-400 mt-1">
                        {new Date(timestamp).toLocaleString()}
                    </p>
                )}
                {!timestamp && isActive && (
                    <p className="text-sm text-gray-400 mt-1">In progress...</p>
                )}
            </div>
        </div>
    );
};

const OrderDetailsPage: React.FC = () => {
    const { jobId } = useParams<{ jobId: string }>();
    const navigate = useNavigate();
    const [job, setJob] = useState<PrintJob | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        if (!jobId) {
            setError('Job ID is required');
            setLoading(false);
            return;
        }

        const fetchJob = async () => {
            try {
                setLoading(true);
                setError(null);
                // Fetch all accepted jobs and find the one with matching job_id
                const jobs = await api.getMyAcceptedJobs();
                const foundJob = jobs.find(j => j.job_id === jobId);
                if (!foundJob) {
                    setError('Job not found');
                } else {
                    setJob(foundJob);
                }
            } catch (err: any) {
                setError(err.message || 'Failed to load job details.');
            } finally {
                setLoading(false);
            }
        };

        fetchJob();
    }, [jobId]);

    const handleUpdateStatus = async (status: 'printed' | 'shipped' | 'delivered') => {
        if (!job) return;
        setUpdating(true);
        try {
            await api.updateJobStatus(job.job_id, status);
            // Refetch job data
            const jobs = await api.getMyAcceptedJobs();
            const updatedJob = jobs.find(j => j.job_id === job.job_id);
            if (updatedJob) {
                setJob(updatedJob);
            }
        } catch (err: any) {
            setError(err.message || `Failed to update job status to ${status}.`);
        } finally {
            setUpdating(false);
        }
    };

    const getNextStatus = (currentStatus: string): 'printed' | 'shipped' | 'delivered' | null => {
        const statusFlow: Record<string, 'printed' | 'shipped' | 'delivered'> = {
            'accepted': 'printed',
            'printed': 'shipped',
            'shipped': 'delivered',
        };
        return statusFlow[currentStatus] || null;
    };

    const getStatusButtonText = (status: string): string => {
        const nextStatus = getNextStatus(status);
        if (!nextStatus) return 'Completed';
        
        const labels: Record<string, string> = {
            'printed': 'Mark as Printed',
            'shipped': 'Mark as Shipped',
            'delivered': 'Mark as Delivered',
        };
        return labels[nextStatus] || 'Update Status';
    };

    const getStatusTimeline = () => {
        if (!job) return [];

        const statusOrder = ['pending_acceptance', 'accepted', 'printed', 'shipped', 'delivered'];
        const currentStatus = job.status || 'accepted';
        const currentIndex = statusOrder.indexOf(currentStatus);

        return statusOrder.map((status, index) => {
            let timestamp: string | null = null;
            if (status === 'accepted' && job.created_at) timestamp = job.created_at;
            if (status === 'printed' && job.printed_at) timestamp = job.printed_at;
            if (status === 'shipped' && job.shipped_at) timestamp = job.shipped_at;
            if (status === 'delivered' && job.delivered_at) timestamp = job.delivered_at;

            const isCompleted = index < currentIndex;
            const isActive = index === currentIndex;

            return {
                status,
                timestamp,
                isCompleted,
                isActive,
            };
        });
    };

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <Spinner text="Loading order details..." />
            </div>
        );
    }

    if (error || !job) {
        return (
            <div className="space-y-4">
                <Alert variant="error" message={error || 'Job not found'} />
                <Button onClick={() => navigate('/printer/dashboard')} variant="secondary">
                    <Icons.ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
            </div>
        );
    }

    const nextStatus = getNextStatus(job.status || 'accepted');
    const timeline = getStatusTimeline();

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        onClick={() => navigate('/printer/dashboard')}
                        variant="ghost"
                        size="icon"
                    >
                        <Icons.ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">Order Details</h1>
                        <p className="text-gray-400">Job ID: {job.job_id}</p>
                    </div>
                </div>
                <StatusBadge status={job.status || 'accepted'} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Image and Details */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Image */}
                    <Card className="p-0 overflow-hidden">
                        <img
                            src={job.upscaled_image_url || job.preview_image_url}
                            alt={job.artwork_name}
                            className="w-full h-96 object-cover"
                        />
                    </Card>

                    {/* Order Information */}
                    <Card>
                        <h2 className="text-xl font-bold mb-4">Order Information</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-gray-400 text-sm">Artwork Name</p>
                                <p className="font-semibold">{job.artwork_name}</p>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm">Frame Size</p>
                                <p className="font-semibold">{job.frame_size || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm">Price</p>
                                <p className="font-semibold text-primary-cyan">₦{job.price_naira.toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm">Order Date</p>
                                <p className="font-semibold">{new Date(job.created_at).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </Card>

                    {/* Delivery Information */}
                    <Card>
                        <h2 className="text-xl font-bold mb-4">Delivery Information</h2>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <Icons.MapPin className="h-5 w-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-gray-400 text-sm">Address</p>
                                    <p className="font-semibold">{job.delivery_address}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Icons.MapPin className="h-5 w-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-gray-400 text-sm">City</p>
                                    <p className="font-semibold">{job.delivery_city}{job.delivery_state ? `, ${job.delivery_state}` : ''}</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right Column - Status Timeline and Actions */}
                <div className="space-y-6">
                    {/* Status Timeline */}
                    <Card>
                        <h2 className="text-xl font-bold mb-4">Status Timeline</h2>
                        <div className="space-y-2">
                            {timeline.map((item, index) => (
                                <StatusTimelineItem
                                    key={item.status}
                                    status={item.status}
                                    timestamp={item.timestamp}
                                    isActive={item.isActive}
                                    isCompleted={item.isCompleted}
                                />
                            ))}
                        </div>
                    </Card>

                    {/* Actions */}
                    {nextStatus && (
                        <Card>
                            <h2 className="text-xl font-bold mb-4">Actions</h2>
                            <Button
                                className="w-full"
                                onClick={() => handleUpdateStatus(nextStatus)}
                                disabled={updating}
                                isLoading={updating}
                                variant="primary"
                            >
                                {updating ? 'Updating...' : getStatusButtonText(job.status || 'accepted')}
                            </Button>
                        </Card>
                    )}

                    {!nextStatus && (
                        <Card>
                            <div className="p-4 bg-green-600 text-white text-center rounded-lg">
                                <Icons.Check className="h-8 w-8 mx-auto mb-2" />
                                <p className="font-semibold">Order Completed</p>
                            </div>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OrderDetailsPage;

