import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Icons } from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { api } from '../services/api';
import { supabase } from '../services/supabase';
import { debugGetAllOrders } from '../services/supabaseDb';
import type { PrinterStats, PrintJob, Printer } from '../types';

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; color: string }> = ({ icon, title, value, color }) => (
    <Card>
        <div className="flex items-center gap-4">
            <div className={`text-${color}`}>{icon}</div>
            <div>
                <p className="text-gray-400">{title}</p>
                <p className={`text-2xl font-bold text-${color}`}>{value}</p>
            </div>
        </div>
    </Card>
);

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

const PrinterDashboardPage: React.FC = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<PrinterStats | null>(null);
    const [jobs, setJobs] = useState<PrintJob[]>([]);
    const [acceptedJobs, setAcceptedJobs] = useState<PrintJob[]>([]);
    const [printer, setPrinter] = useState<Printer | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [acceptingJobId, setAcceptingJobId] = useState<string | null>(null);
    const [decliningJobId, setDecliningJobId] = useState<string | null>(null);
    const [updatingJobId, setUpdatingJobId] = useState<string | null>(null);
    const [debugOrders, setDebugOrders] = useState<any[]>([]); // DEBUG

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const [statsData, jobsData, acceptedJobsData, printerData] = await Promise.all([
                api.getPrinterStats(),
                api.getPrinterJobs(),
                api.getMyAcceptedJobs(),
                api.getPrinterProfile()
            ]);
            setStats(statsData);
            setJobs(jobsData);
            setAcceptedJobs(acceptedJobsData);
            setPrinter(printerData);
        } catch (err: any) {
            setError(err.message || 'Failed to load dashboard data.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        // DEBUG: Fetch raw orders
        debugGetAllOrders().then(setDebugOrders);
    }, [fetchData]);

    // Real-time subscription for new orders and status updates
    useEffect(() => {
        const channel = supabase
            .channel('printer-dashboard-updates')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'wall_art_orders',
                },
                (payload) => {
                    // Don't expose order details in production
                    if ((import.meta as any).env.DEV) {
                        console.log('New order received:', payload.new);
                    }
                    // Refresh job list when new order arrives
                    fetchData();
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'wall_art_orders',
                },
                (payload) => {
                    // Don't expose order details in production
                    if ((import.meta as any).env.DEV) {
                        console.log('Order status updated:', payload.new);
                    }
                    // Refresh data when order status changes
                    fetchData();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchData]);

    const handleAcceptJob = async (jobId: string) => {
        setAcceptingJobId(jobId);
        try {
            await api.acceptJob(jobId);
            // Refetch data to update stats and job list
            fetchData();
        } catch (err: any) {
            setError(err.message || "Failed to accept job.");
        } finally {
            setAcceptingJobId(null);
        }
    };

    const handleDeclineJob = async (jobId: string) => {
        if (!confirm('Are you sure you want to decline this job? You will not see it again.')) {
            return;
        }
        setDecliningJobId(jobId);
        try {
            await api.declineJob(jobId);
            // Refetch data to update job list (declined job will be removed)
            fetchData();
        } catch (err: any) {
            setError(err.message || "Failed to decline job.");
        } finally {
            setDecliningJobId(null);
        }
    };

    const handleUpdateStatus = async (jobId: string, status: 'printed' | 'shipped' | 'delivered') => {
        setUpdatingJobId(jobId);
        try {
            await api.updateJobStatus(jobId, status);
            // Refetch data to update stats and job list
            fetchData();
        } catch (err: any) {
            setError(err.message || `Failed to update job status to ${status}.`);
        } finally {
            setUpdatingJobId(null);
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

    const StatusBanner = () => {
        if (!printer) return null;
        if (!printer.is_approved) {
            switch (printer.approval_status) {
                case 'pending': return <Alert variant="warning" message="Your printer account is pending admin approval." />;
                case 'rejected': return <Alert variant="error" message="Your printer account has been rejected. Please contact support." />;
            }
        } else if (!printer.is_active) {
            return <Alert variant="warning" message="Your printer account is currently inactive." />;
        }
        return <Alert variant="success" message="Your account is active and ready to accept jobs!" />;
    };

    if (loading) return <div className="flex justify-center py-20"><Spinner text="Loading Dashboard..." /></div>;

    return (
        <div className="space-y-8">
            <StatusBanner />
            {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard icon={<Icons.Package className="h-8 w-8" />} title="Total Jobs Received" value={stats?.total_received ?? 0} color="primary-cyan" />
                <StatCard icon={<Icons.Refresh className="h-8 w-8" />} title="Pending Jobs" value={stats?.pending ?? 0} color="yellow-400" />
                <StatCard icon={<Icons.Delivered className="h-8 w-8" />} title="Delivered" value={stats?.delivered ?? 0} color="green-400" />
                <StatCard icon={<Icons.Dollar className="h-8 w-8" />} title="Total Revenue" value={`₦${(stats?.total_revenue_naira ?? 0).toLocaleString()}`} color="green-400" />
            </section>

            {/* My Accepted Jobs Section */}
            {acceptedJobs.length > 0 && (
                <section>
                    <h2 className="text-2xl font-bold mb-4">My Accepted Jobs ({acceptedJobs.length})</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {acceptedJobs.map(job => {
                            const nextStatus = getNextStatus(job.status || 'accepted');
                            const isUpdating = updatingJobId === job.job_id;

                            return (
                                <Card key={job.id} className="p-0 flex flex-col cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate(`/printer/orders/${job.job_id}`)}>
                                    <img src={job.preview_image_url} alt={job.artwork_name} className="w-full h-56 object-cover rounded-t-lg" />
                                    <div className="p-4 flex flex-col flex-grow">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="text-lg font-bold text-white hover:text-primary-cyan transition-colors">{job.artwork_name}</h3>
                                            <StatusBadge status={job.status || 'accepted'} />
                                        </div>
                                        <div className="text-sm text-gray-400 space-y-2 mt-2">
                                            <p>Frame: {job.frame_size || 'N/A'}</p>
                                            <p className="flex items-center gap-2"><Icons.MapPin className="h-4 w-4" /> {job.delivery_city}, {job.delivery_state}</p>
                                            <p className="flex items-center gap-2"><Icons.Calendar className="h-4 w-4" /> {new Date(job.created_at).toLocaleDateString()}</p>
                                            {job.printed_at && (
                                                <p className="text-xs text-green-400">Printed: {new Date(job.printed_at).toLocaleDateString()}</p>
                                            )}
                                            {job.shipped_at && (
                                                <p className="text-xs text-yellow-400">Shipped: {new Date(job.shipped_at).toLocaleDateString()}</p>
                                            )}
                                            {job.delivered_at && (
                                                <p className="text-xs text-green-500">Delivered: {new Date(job.delivered_at).toLocaleDateString()}</p>
                                            )}
                                        </div>
                                        <div className="mt-auto pt-4">
                                            <p className="text-2xl font-bold text-primary-cyan mb-4">₦{(job.price_naira ?? 0).toLocaleString()}</p>
                                            {nextStatus ? (
                                                <Button
                                                    className={`w-full ${nextStatus === 'delivered' ? 'bg-green-600 hover:bg-green-700' : ''}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleUpdateStatus(job.job_id, nextStatus);
                                                    }}
                                                    disabled={isUpdating || updatingJobId !== null}
                                                    isLoading={isUpdating}
                                                    variant="primary"
                                                >
                                                    {isUpdating ? 'Updating...' : getStatusButtonText(job.status || 'accepted')}
                                                </Button>
                                            ) : (
                                                <div className="w-full p-3 bg-green-600 text-white text-center rounded-lg font-semibold">
                                                    ✓ Completed
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Available Jobs Section */}
            <section>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold">Available Jobs ({jobs.filter(j => j.can_accept).length})</h2>
                    <Button onClick={fetchData} variant="secondary" className="flex items-center gap-2">
                        <Icons.Refresh className="h-4 w-4" />
                        Check for Jobs
                    </Button>
                </div>
                {jobs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {jobs.map(job => (
                            <Card key={job.id} className="p-0 flex flex-col">
                                <img src={job.preview_image_url} alt={job.artwork_name} className="w-full h-56 object-cover rounded-t-lg" />
                                <div className="p-4 flex flex-col flex-grow">
                                    <h3 className="text-lg font-bold text-white">{job.artwork_name}</h3>
                                    <div className="text-sm text-gray-400 space-y-2 mt-2">
                                        <p>Frame: {job.frame_size || 'N/A'}</p>
                                        <p className="flex items-center gap-2"><Icons.MapPin className="h-4 w-4" /> {job.delivery_city}, {job.delivery_state}</p>
                                        <p className="flex items-center gap-2"><Icons.Calendar className="h-4 w-4" /> {new Date(job.created_at).toLocaleDateString()}</p>
                                    </div>
                                    <div className="mt-auto pt-4">
                                        <p className="text-2xl font-bold text-primary-cyan mb-4">₦{job.price_naira.toLocaleString()}</p>
                                        <div className="flex gap-2">
                                            <Button
                                                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600"
                                                onClick={() => handleAcceptJob(job.job_id)}
                                                disabled={!job.can_accept || acceptingJobId !== null || decliningJobId !== null}
                                                isLoading={acceptingJobId === job.job_id}
                                            >
                                                {job.can_accept ? (acceptingJobId === job.job_id ? 'Accepting...' : 'Accept Job') : 'Job Taken'}
                                            </Button>
                                            {job.can_accept && (
                                                <Button
                                                    className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-600"
                                                    onClick={() => handleDeclineJob(job.job_id)}
                                                    disabled={acceptingJobId !== null || decliningJobId !== null}
                                                    isLoading={decliningJobId === job.job_id}
                                                    variant="secondary"
                                                >
                                                    {decliningJobId === job.job_id ? 'Declining...' : 'Decline'}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 border-2 border-dashed border-primary-purple/30 rounded-lg">
                        <Icons.Package className="mx-auto h-20 w-20 text-gray-600" />
                        <h3 className="mt-4 text-xl font-semibold">No available jobs at the moment</h3>
                        <p className="mt-1 text-gray-400">Check back later for new print jobs.</p>
                    </div>
                )}
            </section>

            {/* DEBUG SECTION */}
            <section className="mt-12 p-6 bg-gray-800 rounded-lg border border-red-500/50">
                <h2 className="text-xl font-bold text-red-400 mb-4">🐞 Debug: Raw Database Orders (Last 10)</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-300">
                        <thead className="text-xs text-gray-400 uppercase bg-gray-700">
                            <tr>
                                <th className="px-4 py-2">ID</th>
                                <th className="px-4 py-2">Status</th>
                                <th className="px-4 py-2">City</th>
                                <th className="px-4 py-2">State</th>
                                <th className="px-4 py-2">Accepted By</th>
                                <th className="px-4 py-2">Created At</th>
                                <th className="px-4 py-2">Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {debugOrders.map(order => (
                                <tr key={order.id} className="border-b border-gray-700">
                                    <td className="px-4 py-2 font-mono">{order.id.substring(0, 8)}...</td>
                                    <td className="px-4 py-2">
                                        <span className={`px-2 py-1 rounded text-xs ${order.status === 'pending_acceptance' ? 'bg-blue-900 text-blue-200' : 'bg-gray-700'
                                            }`}>
                                            {order.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2">{order.delivery_city || 'N/A'}</td>
                                    <td className="px-4 py-2">{order.delivery_state || 'N/A'}</td>
                                    <td className="px-4 py-2 font-mono">{order.accepted_by_printer_id ? 'Yes' : 'NULL'}</td>
                                    <td className="px-4 py-2">{new Date(order.created_at).toLocaleString()}</td>
                                    <td className="px-4 py-2">₦{order.price_naira}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default PrinterDashboardPage;
