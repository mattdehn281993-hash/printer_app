import React, { useState, useEffect } from 'react';
import { Check, X, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { supabase } from '../services/supabase';

interface PendingCreator {
  id: string;
  name: string;
  email: string;
  bio?: string;
  website?: string; // For display - maps from website_url
  website_url?: string; // Actual database column
  approval_status: string;
  is_approved: boolean;
  created_at: string;
  packs_count?: number;
}

interface PendingPrinter {
  id: string;
  business_name: string;
  email: string;
  phone?: string;
  approval_status: string;
  is_approved: boolean;
  created_at: string;
}

interface PendingTemplate {
  id: string;
  name: string;
  description?: string;
  type: 'marketing' | 'prompt_pack';
  created_at: string;
  creator_name?: string;
  creator_email?: string;
  sample_image_url?: string;
  is_active: boolean;
}

const AdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'creators' | 'printers' | 'templates'>('creators');
  const [creators, setCreators] = useState<PendingCreator[]>([]);
  const [printers, setPrinters] = useState<PendingPrinter[]>([]);
  const [templates, setTemplates] = useState<PendingTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('supabase_access_token');
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      
      if (activeTab === 'creators') {
        const response = await fetch(`${supabaseUrl}/functions/v1/portal-admin/creators/pending`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to load pending creators');
        }

        const data = await response.json();
        setCreators(data.creators || []);
      } else if (activeTab === 'printers') {
        const response = await fetch(`${supabaseUrl}/functions/v1/portal-admin/printers/pending`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to load pending printers');
        }

        const data = await response.json();
        setPrinters(data.printers || []);
      } else if (activeTab === 'templates') {
        // Load pending templates (marketing ad templates and prompt packs)
        const [marketingTemplatesResult, promptPacksResult] = await Promise.all([
          supabase
            .from('marketing_ad_templates')
            .select(`
              id,
              name,
              description,
              sample_image_url,
              is_active,
              created_at,
              creator:creators(name, email)
            `)
            .eq('created_by', 'creator')
            .eq('is_active', false)
            .order('created_at', { ascending: false }),
          supabase
            .from('prompt_packs')
            .select(`
              id,
              name,
              description,
              is_active,
              created_at,
              creator:creators(name, email)
            `)
            .eq('created_by', 'creator')
            .eq('is_active', false)
            .order('created_at', { ascending: false }),
        ]);

        if (marketingTemplatesResult.error) throw marketingTemplatesResult.error;
        if (promptPacksResult.error) throw promptPacksResult.error;

        const marketingTemplates: PendingTemplate[] = (marketingTemplatesResult.data || []).map((t: any) => ({
          id: t.id,
          name: t.name,
          description: t.description,
          type: 'marketing',
          created_at: t.created_at,
          creator_name: t.creator?.name,
          creator_email: t.creator?.email,
          sample_image_url: t.sample_image_url,
          is_active: t.is_active,
        }));

        const promptPacks: PendingTemplate[] = (promptPacksResult.data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          type: 'prompt_pack',
          created_at: p.created_at,
          creator_name: p.creator?.name,
          creator_email: p.creator?.email,
          is_active: p.is_active,
        }));

        setTemplates([...marketingTemplates, ...promptPacks]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string, type: 'creator' | 'printer') => {
    setProcessing(`${type}-${id}`);
    setError(null);
    try {
      const token = localStorage.getItem('supabase_access_token');
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      
      const response = await fetch(`${supabaseUrl}/functions/v1/portal-admin/${type}s/${id}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to approve');
      }

      // Reload data
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to approve');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (id: string, type: 'creator' | 'printer') => {
    if (!confirm(`Are you sure you want to reject this ${type}?`)) {
      return;
    }

    setProcessing(`${type}-${id}`);
    setError(null);
    try {
      const token = localStorage.getItem('supabase_access_token');
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      
      const response = await fetch(`${supabaseUrl}/functions/v1/portal-admin/${type}s/${id}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject');
      }

      // Reload data
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to reject');
    } finally {
      setProcessing(null);
    }
  };

  const handleApproveTemplate = async (templateId: string, templateType: 'marketing' | 'prompt_pack') => {
    setProcessing(`template-${templateId}`);
    setError(null);
    try {
      const table = templateType === 'marketing' ? 'marketing_ad_templates' : 'prompt_packs';
      const { error } = await supabase
        .from(table)
        .update({ is_active: true })
        .eq('id', templateId);

      if (error) throw error;

      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to approve template');
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectTemplate = async (templateId: string, templateType: 'marketing' | 'prompt_pack') => {
    if (!confirm(`Are you sure you want to reject this template?`)) {
      return;
    }

    setProcessing(`template-${templateId}`);
    setError(null);
    try {
      const table = templateType === 'marketing' ? 'marketing_ad_templates' : 'prompt_packs';
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', templateId);

      if (error) throw error;

      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to reject template');
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner text="Loading pending approvals..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-gray-400">Review and approve pending creator and printer accounts</p>
        </div>

        {error && (
          <Alert variant="error" className="mb-6">
            {error}
          </Alert>
        )}

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-700">
          <button
            onClick={() => setActiveTab('creators')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'creators'
                ? 'text-primary-purple border-b-2 border-primary-purple'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Pending Creators ({creators.length})
          </button>
          <button
            onClick={() => setActiveTab('printers')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'printers'
                ? 'text-primary-purple border-b-2 border-primary-purple'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Pending Printers ({printers.length})
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'templates'
                ? 'text-primary-purple border-b-2 border-primary-purple'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Pending Templates ({templates.length})
          </button>
        </div>

        {/* Creators Tab */}
        {activeTab === 'creators' && (
          <div className="space-y-4">
            {creators.length === 0 ? (
              <Card>
                <p className="text-gray-400 text-center py-8">No pending creators</p>
              </Card>
            ) : (
              creators.map((creator) => (
                <Card key={creator.id} className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white mb-2">{creator.name}</h3>
                      <p className="text-gray-400 mb-1">Email: {creator.email}</p>
                      {creator.bio && <p className="text-gray-300 mb-2">{creator.bio}</p>}
                      {(creator.website || creator.website_url) && (
                        <a
                          href={creator.website || creator.website_url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-cyan hover:underline"
                        >
                          {creator.website || creator.website_url}
                        </a>
                      )}
                      <p className="text-sm text-gray-500 mt-2">
                        Joined: {new Date(creator.created_at).toLocaleDateString()}
                        {creator.packs_count !== undefined && ` • ${creator.packs_count} packs`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleApprove(creator.id, 'creator')}
                        disabled={processing === `creator-${creator.id}`}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {processing === `creator-${creator.id}` ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleReject(creator.id, 'creator')}
                        disabled={processing === `creator-${creator.id}`}
                        variant="outline"
                        className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Printers Tab */}
        {activeTab === 'printers' && (
          <div className="space-y-4">
            {printers.length === 0 ? (
              <Card>
                <p className="text-gray-400 text-center py-8">No pending printers</p>
              </Card>
            ) : (
              printers.map((printer) => (
                <Card key={printer.id} className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white mb-2">{printer.business_name}</h3>
                      <p className="text-gray-400 mb-1">Email: {printer.email}</p>
                      {printer.phone && <p className="text-gray-300 mb-2">Phone: {printer.phone}</p>}
                      <p className="text-sm text-gray-500 mt-2">
                        Joined: {new Date(printer.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleApprove(printer.id, 'printer')}
                        disabled={processing === `printer-${printer.id}`}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {processing === `printer-${printer.id}` ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleReject(printer.id, 'printer')}
                        disabled={processing === `printer-${printer.id}`}
                        variant="outline"
                        className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div className="space-y-4">
            {templates.length === 0 ? (
              <Card>
                <p className="text-gray-400 text-center py-8">No pending templates</p>
              </Card>
            ) : (
              templates.map((template) => (
                <Card key={template.id} className="p-6">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-semibold text-white">{template.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          template.type === 'marketing' 
                            ? 'bg-purple-500/20 text-purple-300' 
                            : 'bg-blue-500/20 text-blue-300'
                        }`}>
                          {template.type === 'marketing' ? 'Marketing Ad' : 'Prompt Pack'}
                        </span>
                      </div>
                      {template.description && (
                        <p className="text-gray-300 mb-2">{template.description}</p>
                      )}
                      {template.creator_name && (
                        <p className="text-gray-400 mb-1">
                          Creator: {template.creator_name} ({template.creator_email})
                        </p>
                      )}
                      <p className="text-sm text-gray-500 mt-2">
                        Submitted: {new Date(template.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {template.sample_image_url && (
                      <div className="w-32 h-32 flex-shrink-0">
                        <img
                          src={template.sample_image_url}
                          alt={template.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleApproveTemplate(template.id, template.type)}
                        disabled={processing === `template-${template.id}`}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {processing === `template-${template.id}` ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleRejectTemplate(template.id, template.type)}
                        disabled={processing === `template-${template.id}`}
                        variant="outline"
                        className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;

