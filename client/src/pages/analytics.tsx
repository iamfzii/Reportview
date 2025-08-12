import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, BarChart, PieChart, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const CURRENT_USER_ID = "user-123";

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("30");

  const { data: reports, isLoading: reportsLoading } = useQuery<any[]>({
    queryKey: ['/api/reports', CURRENT_USER_ID],
  });

  const { data: behavior, isLoading: behaviorLoading } = useQuery<any>({
    queryKey: ['/api/analytics', CURRENT_USER_ID, 'behavior'],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<any>({
    queryKey: ['/api/dashboard', CURRENT_USER_ID],
  });

  const getMetrics = () => {
    if (!reports || !Array.isArray(reports)) return null;

    const totalReports = reports.length;
    const deliveredReports = reports.filter((r: any) => r.status === 'delivered').length;
    const processingReports = reports.filter((r: any) => r.status === 'processing').length;
    const failedReports = reports.filter((r: any) => r.status === 'failed').length;

    const deliveryRate = totalReports > 0 ? (deliveredReports / totalReports * 100).toFixed(1) : 0;
    const failureRate = totalReports > 0 ? (failedReports / totalReports * 100).toFixed(1) : 0;

    return {
      totalReports,
      deliveredReports,
      processingReports,
      failedReports,
      deliveryRate: parseFloat(deliveryRate as string),
      failureRate: parseFloat(failureRate as string)
    };
  };

  const metrics = getMetrics();

  const getReportsByPeriod = () => {
    if (!reports || !Array.isArray(reports)) return [];

    const now = new Date();
    const days = parseInt(timeRange);
    const periods: Record<string, number> = {};

    for (let i = 0; i < days; i++) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = date.toISOString().split('T')[0];
      periods[key] = 0;
    }

    reports.forEach((report: any) => {
      const reportDate = new Date(report.createdAt).toISOString().split('T')[0];
      if (periods.hasOwnProperty(reportDate)) {
        periods[reportDate]++;
      }
    });

    return Object.entries(periods)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({
        date,
        count,
        displayDate: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      }));
  };

  const chartData = getReportsByPeriod();
  const maxValue = Math.max(...chartData.map(d => d.count), 1);

  const getEngagementMetrics = () => {
    if (!behavior || typeof behavior !== 'object') return null;

    const actions = behavior.actionCounts || {};
    const totalActions = Object.values(actions).reduce((sum: number, count: any) => sum + (Number(count) || 0), 0);

    return {
      totalActions,
      reportViews: actions.report_view || 0,
      reportEdits: actions.report_edit || 0,
      templateUses: actions.template_use || 0,
      engagementRate: totalActions > 0 ? ((actions.report_view || 0) / totalActions * 100).toFixed(1) : 0
    };
  };

  const engagement = getEngagementMetrics();

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar currentPath="/analytics" />
      
      <div className="flex-1 overflow-auto">
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
              <p className="text-gray-600">Track your report performance and user engagement.</p>
            </div>
            <div className="flex items-center space-x-4">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Demo User</p>
                  <p className="text-xs text-gray-500">Report Manager</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-6 space-y-6">
          {/* Overview Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Total Reports</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {reportsLoading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : (
                        metrics?.totalReports || 0
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <BarChart className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Delivery Rate</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {reportsLoading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : (
                        `${metrics?.deliveryRate || 0}%`
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">User Actions</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {behaviorLoading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : (
                        engagement?.totalActions || 0
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Activity className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Engagement Rate</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                      {behaviorLoading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : (
                        `${engagement?.engagementRate || 0}%`
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <PieChart className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Report Generation Trend */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Report Generation Trend</CardTitle>
              </CardHeader>
              <CardContent>
                {reportsLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : (
                  <>
                    <div className="h-64 bg-gray-50 rounded-lg flex items-end justify-center space-x-2 p-4">
                      {chartData.slice(-14).map((item) => (
                        <div key={item.date} className="flex flex-col items-center">
                          <div
                            className="bg-primary-500 rounded-t hover:bg-primary-600 cursor-pointer transition-colors"
                            style={{
                              width: "20px",
                              height: `${Math.max((item.count / maxValue) * 200, 4)}px`
                            }}
                            title={`${item.count} reports on ${item.displayDate}`}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
                      <span>{chartData[0]?.displayDate}</span>
                      <span>Today</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Status Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Report Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {reportsLoading ? (
                  <>
                    {[...Array(4)].map((_, i) => (
                      <Skeleton key={i} className="h-8 w-full" />
                    ))}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Delivered</span>
                      <div className="flex items-center space-x-2">
                        <Badge variant="default" className="bg-green-500">
                          {metrics?.deliveredReports || 0}
                        </Badge>
                        <span className="text-sm text-gray-600">
                          {metrics?.deliveryRate}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Processing</span>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary" className="bg-blue-500 text-white">
                          {metrics?.processingReports || 0}
                        </Badge>
                        <span className="text-sm text-gray-600">
                          {metrics && metrics.totalReports > 0 
                            ? ((metrics.processingReports / metrics.totalReports) * 100).toFixed(1)
                            : 0}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Failed</span>
                      <div className="flex items-center space-x-2">
                        <Badge variant="destructive">
                          {metrics?.failedReports || 0}
                        </Badge>
                        <span className="text-sm text-gray-600">
                          {metrics?.failureRate}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-sm font-medium text-gray-900">Total</span>
                      <Badge variant="outline">
                        {metrics?.totalReports || 0}
                      </Badge>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* User Engagement */}
          <Card>
            <CardHeader>
              <CardTitle>User Engagement</CardTitle>
            </CardHeader>
            <CardContent>
              {behaviorLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{engagement?.reportViews || 0}</p>
                    <p className="text-sm text-gray-600">Report Views</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{engagement?.reportEdits || 0}</p>
                    <p className="text-sm text-gray-600">Report Edits</p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">{engagement?.templateUses || 0}</p>
                    <p className="text-sm text-gray-600">Template Uses</p>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <p className="text-2xl font-bold text-orange-600">{(behavior && behavior.mostUsedTemplate) ? '1' : '0'}</p>
                    <p className="text-sm text-gray-600">Top Template</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
