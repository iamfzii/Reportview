import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/sidebar";
import StatsCards from "@/components/stats-cards";
import IntegrationsPanel from "@/components/integrations-panel";
import RecentReports from "@/components/recent-reports";
import AnalyticsChart from "@/components/analytics-chart";
import TemplateManager from "@/components/template-manager";
import AIInsights from "@/components/ai-insights";
import NotificationsDropdown from "@/components/notifications-dropdown";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Mock user ID - in production this would come from auth
const CURRENT_USER_ID = "user-123";

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Fetch dashboard data
  const { data: stats, isLoading: statsLoading } = useQuery<{
    activeProjects: number;
    reportsGenerated: number;
    automationRate: number;
    timeSaved: string;
  }>({
    queryKey: ['/api/dashboard', CURRENT_USER_ID],
  });

  const { data: reports, isLoading: reportsLoading } = useQuery<any[]>({
    queryKey: ['/api/reports', CURRENT_USER_ID],
  });

  const { data: integrations, isLoading: integrationsLoading } = useQuery<any[]>({
    queryKey: ['/api/integrations', CURRENT_USER_ID],
  });

  const { data: templates, isLoading: templatesLoading } = useQuery<any[]>({
    queryKey: ['/api/templates', CURRENT_USER_ID],
  });

  const { data: insights, isLoading: insightsLoading } = useQuery<{
    optimalSendTime: string;
    popularContent: string;
    recommendation: string;
    engagementTrends?: any;
  }>({
    queryKey: ['/api/ai/insights', CURRENT_USER_ID],
  });

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/reports/generate', {
        userId: CURRENT_USER_ID,
        title: `Weekly Progress Report - ${new Date().toDateString()}`
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reports'] });
      toast({
        title: "Report Generated",
        description: "Your weekly progress report has been generated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    try {
      await generateReportMutation.mutateAsync();
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleLogBehavior = async (action: string, entityType?: string, entityId?: string, metadata?: any) => {
    try {
      await apiRequest('POST', '/api/analytics/behavior', {
        userId: CURRENT_USER_ID,
        action,
        entityType,
        entityId,
        metadata
      });
    } catch (error) {
      // Silently handle behavior logging errors
      console.warn('Failed to log behavior:', error);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar currentPath="/" />
      
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">Welcome back! Here's your weekly automation overview.</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                onClick={handleGenerateReport}
                disabled={isGeneratingReport}
                className="bg-primary-500 hover:bg-primary-600 text-white"
              >
                {isGeneratingReport ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Generate Report
                  </>
                )}
              </Button>
              <NotificationsDropdown />
              <div className="flex items-center space-x-3 ml-4">
                <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Demo User</p>
                  <p className="text-xs text-gray-500">Report Manager</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-6">
          <StatsCards 
            stats={stats} 
            isLoading={statsLoading}
            onInteraction={(action, metadata) => handleLogBehavior(action, 'stats', undefined, metadata)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <IntegrationsPanel 
              integrations={integrations}
              isLoading={integrationsLoading}
              onInteraction={(action, entityId, metadata) => handleLogBehavior(action, 'integration', entityId, metadata)}
            />
            <RecentReports 
              reports={reports?.slice(0, 5)}
              isLoading={reportsLoading}
              onInteraction={(action, reportId, metadata) => handleLogBehavior(action, 'report', reportId, metadata)}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <AnalyticsChart 
              userId={CURRENT_USER_ID}
              onInteraction={(action, metadata) => handleLogBehavior(action, 'analytics', undefined, metadata)}
            />
            <TemplateManager 
              templates={templates}
              isLoading={templatesLoading}
              onInteraction={(action, templateId, metadata) => handleLogBehavior(action, 'template', templateId, metadata)}
            />
          </div>

          <AIInsights 
            insights={insights}
            isLoading={insightsLoading}
            onInteraction={(action, metadata) => handleLogBehavior(action, 'ai_insights', undefined, metadata)}
          />
        </main>
      </div>
    </div>
  );
}
