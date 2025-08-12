import { storage } from "../storage";
import { integrationsService } from "./integrations";
import type { Report, InsertReport } from "@shared/schema";

class ReportsService {
  async generateReport(userId: string, templateId?: string, title?: string): Promise<Report> {
    // Get user's integrations and projects
    const integrations = await storage.getIntegrations(userId);
    const projects = await storage.getProjects(userId);
    
    // Collect data from all integrated tools
    const reportData: any = {
      summary: {
        totalProjects: projects.length,
        activeIntegrations: integrations.filter(i => i.isActive).length,
        generatedAt: new Date()
      },
      projects: [],
      insights: {}
    };

    // Fetch data for each project
    for (const project of projects) {
      const integration = integrations.find(i => i.id === project.integrationId);
      if (!integration || !integration.isActive) continue;

      try {
        const projectData = await integrationsService.fetchProjectData(integration, project.externalId);
        const processedData = this.processProjectData(integration.type as any, projectData);
        
        reportData.projects.push({
          name: project.name,
          type: integration.type,
          ...processedData
        });
      } catch (error) {
        console.error(`Failed to fetch data for project ${project.name}:`, error);
      }
    }

    // Generate insights
    reportData.insights = this.generateInsights(reportData.projects);

    // Use template if provided
    let template = null;
    if (templateId) {
      template = await storage.getReportTemplate(templateId);
      if (template) {
        await storage.incrementTemplateUsage(templateId);
      }
    }

    // Create report
    const reportInsert: InsertReport = {
      userId,
      templateId,
      title: title || `Weekly Progress Report - ${new Date().toDateString()}`,
      content: this.formatReportContent(reportData, template),
      status: "completed",
      metrics: {
        totalProjects: reportData.projects.length,
        totalTasks: reportData.projects.reduce((sum: number, p: any) => sum + (p.totalTasks || 0), 0),
        completedTasks: reportData.projects.reduce((sum: number, p: any) => sum + (p.completedTasks || 0), 0)
      }
    };

    return await storage.createReport(reportInsert);
  }

  private processProjectData(type: string, data: any[]): any {
    switch (type) {
      case "trello":
        return this.processTrelloData(data);
      case "asana":
        return this.processAsanaData(data);
      case "github":
        return this.processGitHubData(data);
      default:
        return { totalTasks: 0, completedTasks: 0, data };
    }
  }

  private processTrelloData(cards: any[]): any {
    const totalTasks = cards.length;
    const completedTasks = cards.filter(card => card.closed).length;
    const recentActivity = cards
      .filter(card => new Date(card.dateLastActivity) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .length;

    return {
      totalTasks,
      completedTasks,
      recentActivity,
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks * 100).toFixed(1) : 0,
      tasksByList: cards.reduce((acc, card) => {
        const list = card.list?.name || "Unknown";
        acc[list] = (acc[list] || 0) + 1;
        return acc;
      }, {})
    };
  }

  private processAsanaData(tasks: any[]): any {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.completed).length;
    const recentActivity = tasks
      .filter(task => new Date(task.modified_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .length;

    return {
      totalTasks,
      completedTasks,
      recentActivity,
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks * 100).toFixed(1) : 0,
      tasksBySection: tasks.reduce((acc, task) => {
        const section = task.memberships?.[0]?.section?.name || "No Section";
        acc[section] = (acc[section] || 0) + 1;
        return acc;
      }, {})
    };
  }

  private processGitHubData(issues: any[]): any {
    const totalTasks = issues.length;
    const completedTasks = issues.filter(issue => issue.state === "closed").length;
    const recentActivity = issues
      .filter(issue => new Date(issue.updated_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .length;

    return {
      totalTasks,
      completedTasks,
      recentActivity,
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks * 100).toFixed(1) : 0,
      issuesByLabel: issues.reduce((acc, issue) => {
        issue.labels.forEach((label: any) => {
          acc[label.name] = (acc[label.name] || 0) + 1;
        });
        return acc;
      }, {})
    };
  }

  private generateInsights(projects: any[]): any {
    const totalTasks = projects.reduce((sum, p) => sum + (p.totalTasks || 0), 0);
    const totalCompleted = projects.reduce((sum, p) => sum + (p.completedTasks || 0), 0);
    const overallCompletion = totalTasks > 0 ? (totalCompleted / totalTasks * 100).toFixed(1) : 0;

    const mostActiveProject = projects.reduce((max, project) => 
      (project.recentActivity || 0) > (max.recentActivity || 0) ? project : max, projects[0] || {});

    const recommendations = [];
    if (parseFloat(overallCompletion.toString()) < 50) {
      recommendations.push("Consider reviewing project priorities and deadlines");
    }
    if (projects.some(p => (p.recentActivity || 0) === 0)) {
      recommendations.push("Some projects show no recent activity - check if they need attention");
    }

    return {
      overallCompletion: parseFloat(overallCompletion.toString()),
      mostActiveProject: mostActiveProject.name || "N/A",
      recommendations,
      weeklyTrend: "up", // Simplified - could be calculated from historical data
      productivityScore: Math.min(100, Math.round((parseFloat(overallCompletion.toString()) + (projects.length * 10)) / 2))
    };
  }

  private formatReportContent(data: any, template: any): any {
    if (template && template.content) {
      // Apply template formatting
      return {
        ...template.content,
        data,
        generatedAt: new Date(),
        customSections: this.applyTemplateLogic(template.content, data)
      };
    }

    // Default format
    return {
      title: "Weekly Progress Report",
      summary: data.summary,
      projects: data.projects,
      insights: data.insights,
      sections: [
        {
          title: "Executive Summary",
          content: `This week we tracked ${data.projects.length} active projects with an overall completion rate of ${data.insights.overallCompletion}%.`
        },
        {
          title: "Project Details",
          content: data.projects.map((p: any) => ({
            name: p.name,
            type: p.type,
            completion: p.completionRate,
            activity: p.recentActivity
          }))
        },
        {
          title: "Insights & Recommendations",
          content: data.insights.recommendations
        }
      ]
    };
  }

  private applyTemplateLogic(template: any, data: any): any[] {
    // Basic template logic - can be expanded
    const sections = [];
    
    if (template.includeExecutiveSummary) {
      sections.push({
        title: "Executive Summary",
        content: `Generated report for ${data.projects.length} projects with ${data.insights.overallCompletion}% completion rate.`
      });
    }

    if (template.includeProjectBreakdown) {
      sections.push({
        title: "Project Breakdown",
        content: data.projects
      });
    }

    if (template.includeInsights) {
      sections.push({
        title: "AI Insights",
        content: data.insights
      });
    }

    return sections;
  }

  async scheduleReport(scheduleId: string): Promise<void> {
    const schedule = await storage.getSchedule(scheduleId);
    if (!schedule || !schedule.isActive) return;

    try {
      const report = await this.generateReport(
        schedule.userId, 
        schedule.templateId || undefined, 
        `Scheduled: ${schedule.name}`
      );

      // Update report status and schedule for delivery
      await storage.updateReport(report.id, {
        status: "processing",
        recipients: schedule.recipients,
        scheduledFor: new Date()
      });

      // Update schedule last run
      const nextRun = this.calculateNextRun(schedule.cronExpression);
      await storage.updateScheduleLastRun(schedule.id, new Date(), nextRun);

    } catch (error) {
      console.error(`Failed to generate scheduled report for schedule ${scheduleId}:`, error);
    }
  }

  private calculateNextRun(cronExpression: string): Date {
    // Simple cron calculation - in production use a proper cron library
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return nextWeek;
  }
}

export const reportsService = new ReportsService();
