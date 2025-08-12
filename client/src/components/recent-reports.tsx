import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, MoreHorizontal } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Report {
  id: string;
  title: string;
  status: string;
  createdAt: string;
}

interface RecentReportsProps {
  reports?: Report[];
  isLoading: boolean;
  onInteraction: (action: string, reportId?: string, metadata?: any) => void;
}

export default function RecentReports({ reports, isLoading, onInteraction }: RecentReportsProps) {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "delivered":
        return "bg-green-100 text-green-800";
      case "processing":
        return "bg-blue-100 text-blue-800";
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "failed":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getReportIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "delivered":
        return "bg-primary-100 text-primary-600";
      case "processing":
        return "bg-orange-100 text-orange-600";
      case "draft":
        return "bg-gray-100 text-gray-600";
      case "failed":
        return "bg-red-100 text-red-600";
      default:
        return "bg-purple-100 text-purple-600";
    }
  };

  const handleReportClick = (report: Report) => {
    onInteraction('report_view', report.id, { title: report.title, status: report.status });
  };

  const handleMenuClick = (reportId: string) => {
    onInteraction('report_menu_click', reportId);
  };

  if (isLoading) {
    return (
      <div className="lg:col-span-2">
        <Card>
          <CardHeader className="pb-6">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-8 w-16" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <Skeleton className="h-20 w-full rounded-lg" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="lg:col-span-2">
      <Card>
        <CardHeader className="pb-6">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">Recent Reports</CardTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary-600 font-medium hover:text-primary-700"
              onClick={() => onInteraction('view_all_reports_click')}
            >
              View All
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {reports && reports.length > 0 ? (
            reports.map((report) => (
              <div
                key={report.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => handleReportClick(report)}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getReportIcon(report.status)}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{report.title}</h4>
                    <p className="text-sm text-gray-600">
                      Generated on {new Date(report.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short', 
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge className={`px-2 py-1 text-xs rounded-full ${getStatusColor(report.status)}`}>
                    {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                  </Badge>
                  <button 
                    className="text-gray-400 hover:text-gray-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMenuClick(report.id);
                    }}
                  >
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">📄</div>
              <p className="text-gray-600">No reports generated yet</p>
              <p className="text-sm text-gray-500 mt-2">Generate your first report to see it here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
