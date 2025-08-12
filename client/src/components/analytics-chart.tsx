import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";

interface AnalyticsChartProps {
  userId: string;
  onInteraction: (action: string, metadata?: any) => void;
}

export default function AnalyticsChart({ userId, onInteraction }: AnalyticsChartProps) {
  const [timeRange, setTimeRange] = useState("30");

  const { data: reports, isLoading } = useQuery<any[]>({
    queryKey: ['/api/reports', userId],
  });

  // Generate chart data from reports
  const chartData = useMemo(() => {
    if (!reports) return [];

    const now = new Date();
    const days = parseInt(timeRange);
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    // Create buckets for each day
    const buckets: Record<string, number> = {};
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const key = date.toISOString().split('T')[0];
      buckets[key] = 0;
    }

    // Count reports per day
    if (Array.isArray(reports)) {
      reports.forEach((report: any) => {
        const reportDate = new Date(report.createdAt).toISOString().split('T')[0];
        if (buckets.hasOwnProperty(reportDate)) {
          buckets[reportDate]++;
        }
      });
    }

    return Object.entries(buckets).map(([date, count]) => ({
      date,
      count,
      displayDate: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }));
  }, [reports, timeRange]);

  const maxValue = Math.max(...chartData.map(d => d.count), 1);

  const handleTimeRangeChange = (value: string) => {
    setTimeRange(value);
    onInteraction('analytics_time_range_change', { timeRange: value });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-8 w-32" />
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-6">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Report Generation Trends</CardTitle>
          <Select value={timeRange} onValueChange={handleTimeRangeChange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Simple Chart Implementation */}
        <div className="h-64 bg-gray-50 rounded-lg flex items-end justify-center space-x-2 p-4">
          {chartData.slice(-7).map((item, index) => (
            <div key={item.date} className="flex flex-col items-center">
              <div
                className="bg-primary-500 rounded-t hover:bg-primary-600 cursor-pointer transition-colors"
                style={{
                  width: "32px",
                  height: `${Math.max((item.count / maxValue) * 200, 8)}px`
                }}
                onClick={() => onInteraction('chart_bar_click', { date: item.date, count: item.count })}
                title={`${item.count} reports on ${item.displayDate}`}
              />
            </div>
          ))}
        </div>
        
        <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
          {chartData.slice(-7).map((item, index) => (
            <span key={item.date} className="text-center" style={{ minWidth: "32px" }}>
              {item.displayDate}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
