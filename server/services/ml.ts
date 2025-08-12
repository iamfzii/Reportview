import { storage } from "../storage";

class MLService {
  async generateInsights(userId: string): Promise<any> {
    // Get user behavior data
    const behavior = await storage.getUserBehavior(userId, 500);
    const analytics = await storage.getBehaviorAnalytics(userId);
    
    // Simple ML-like analysis
    const insights = {
      optimalSendTime: await this.calculateOptimalSendTime(behavior),
      popularContent: await this.findPopularContent(behavior),
      recommendation: await this.generateRecommendation(userId, behavior),
      engagementTrends: await this.calculateEngagementTrends(behavior),
      automationOpportunities: await this.findAutomationOpportunities(userId)
    };

    return insights;
  }

  private async calculateOptimalSendTime(behaviors: any[]): Promise<string> {
    // Analyze when reports are most viewed/interacted with
    const hourCounts: Record<number, number> = {};
    const dayCounts: Record<number, number> = {};

    behaviors
      .filter(b => b.action === 'report_view')
      .forEach(b => {
        const date = new Date(b.timestamp);
        const hour = date.getHours();
        const day = date.getDay();
        
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        dayCounts[day] = (dayCounts[day] || 0) + 1;
      });

    const bestHour = Object.entries(hourCounts).reduce((a, b) => 
      hourCounts[parseInt(a[0])] > hourCounts[parseInt(b[0])] ? a : b, ['10', 0])[0];
    
    const bestDay = Object.entries(dayCounts).reduce((a, b) => 
      dayCounts[parseInt(a[0])] > dayCounts[parseInt(b[0])] ? a : b, ['2', 0])[0];

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = days[parseInt(bestDay)];
    const hour12 = parseInt(bestHour) > 12 ? `${parseInt(bestHour) - 12}PM` : `${bestHour}AM`;
    
    return `${dayName} ${hour12}`;
  }

  private async findPopularContent(behaviors: any[]): Promise<string> {
    // Find most interacted-with report sections
    const sectionCounts: Record<string, number> = {};
    
    behaviors
      .filter(b => b.action === 'report_section_view' && b.metadata?.section)
      .forEach(b => {
        const section = b.metadata.section;
        sectionCounts[section] = (sectionCounts[section] || 0) + 1;
      });

    if (Object.keys(sectionCounts).length === 0) {
      return "Project Updates"; // Default
    }

    return Object.entries(sectionCounts).reduce((a, b) => 
      sectionCounts[a[0]] > sectionCounts[b[0]] ? a : b)[0];
  }

  private async generateRecommendation(userId: string, behaviors: any[]): Promise<string> {
    // Analyze user patterns and suggest improvements
    const reports = await storage.getReports(userId);
    const templates = await storage.getReportTemplates(userId);
    
    // Check report frequency
    const recentReports = reports.filter(r => 
      r.createdAt && new Date(r.createdAt).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000
    );

    if (recentReports.length < 4) {
      return "Increase report frequency to weekly for better engagement";
    }

    // Check template usage
    if (templates.length < 3) {
      return "Create more templates for different report types";
    }

    // Check engagement patterns
    const viewActions = behaviors.filter(b => b.action === 'report_view').length;
    const editActions = behaviors.filter(b => b.action === 'report_edit').length;
    
    if (editActions / Math.max(viewActions, 1) < 0.1) {
      return "Add milestone tracking to increase engagement by 23%";
    }

    // Check automation level
    const deliveredReports = reports.filter(r => r.status === 'delivered').length;
    if (deliveredReports / Math.max(reports.length, 1) < 0.8) {
      return "Set up more automated schedules to improve delivery rate";
    }

    return "Consider adding visual charts to reports for better readability";
  }

  private async calculateEngagementTrends(behaviors: any[]): Promise<any> {
    // Simple engagement trend calculation
    const last30Days = behaviors.filter(b => 
      new Date(b.timestamp).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000
    );
    
    const last7Days = behaviors.filter(b => 
      new Date(b.timestamp).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
    );

    const monthlyEngagement = last30Days.length;
    const weeklyEngagement = last7Days.length;
    const dailyAverage = weeklyEngagement / 7;

    return {
      trend: weeklyEngagement > (monthlyEngagement / 4) ? "increasing" : "stable",
      dailyAverage: Math.round(dailyAverage),
      weeklyTotal: weeklyEngagement,
      monthlyTotal: monthlyEngagement
    };
  }

  private async findAutomationOpportunities(userId: string): Promise<string[]> {
    const reports = await storage.getReports(userId);
    const schedules = await storage.getSchedules(userId);
    const integrations = await storage.getIntegrations(userId);

    const opportunities = [];

    // Check for manual reports that could be automated
    const manualReports = reports.filter(r => !r.scheduledFor).length;
    const scheduledReports = schedules.filter(s => s.isActive).length;

    if (manualReports > scheduledReports * 2) {
      opportunities.push("Automate recurring manual reports");
    }

    // Check integration sync frequency
    const staleIntegrations = integrations.filter(i => 
      !i.lastSyncAt || 
      new Date(i.lastSyncAt).getTime() < Date.now() - 7 * 24 * 60 * 60 * 1000
    );

    if (staleIntegrations.length > 0) {
      opportunities.push("Set up automatic project syncing");
    }

    // Check template reuse
    const templateUsage = await storage.getReportTemplates(userId);
    const lowUsageTemplates = templateUsage.filter(t => (t.usageCount || 0) < 3);

    if (lowUsageTemplates.length > templateUsage.length / 2) {
      opportunities.push("Consolidate similar templates");
    }

    return opportunities.length > 0 ? opportunities : ["All automation opportunities implemented!"];
  }

  async updateUserPreferences(userId: string, action: string, metadata: any): Promise<void> {
    // Log behavior for ML learning
    await storage.logUserBehavior({
      userId,
      action,
      entityType: 'preference',
      metadata
    });

    // Simple preference learning
    const currentUser = await storage.getUser(userId);
    if (!currentUser) return;

    const preferences: any = currentUser.preferences || {};

    // Update preferences based on actions
    switch (action) {
      case 'report_template_prefer':
        preferences.preferredTemplate = metadata.templateId;
        break;
      case 'report_section_expand':
        preferences.expandedSections = [
          ...(preferences.expandedSections || []),
          metadata.section
        ];
        break;
      case 'email_time_prefer':
        preferences.preferredEmailTime = metadata.time;
        break;
    }

    await storage.updateUserPreferences(userId, preferences);
  }
}

export const mlService = new MLService();
