import { 
  users, integrations, projects, reportTemplates, reports, userBehavior, schedules,
  type User, type InsertUser, type Integration, type InsertIntegration,
  type Project, type InsertProject, type ReportTemplate, type InsertReportTemplate,
  type Report, type InsertReport, type UserBehavior, type InsertUserBehavior,
  type Schedule, type InsertSchedule
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserPreferences(userId: string, preferences: any): Promise<User>;

  // Integrations
  getIntegrations(userId: string): Promise<Integration[]>;
  getIntegration(id: string): Promise<Integration | undefined>;
  createIntegration(integration: InsertIntegration): Promise<Integration>;
  updateIntegration(id: string, updates: Partial<Integration>): Promise<Integration>;
  deleteIntegration(id: string): Promise<void>;

  // Projects
  getProjects(userId: string): Promise<Project[]>;
  getProjectsByIntegration(integrationId: string): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, updates: Partial<Project>): Promise<Project>;
  deleteProject(id: string): Promise<void>;

  // Report Templates
  getReportTemplates(userId: string): Promise<ReportTemplate[]>;
  getReportTemplate(id: string): Promise<ReportTemplate | undefined>;
  createReportTemplate(template: InsertReportTemplate): Promise<ReportTemplate>;
  updateReportTemplate(id: string, updates: Partial<ReportTemplate>): Promise<ReportTemplate>;
  deleteReportTemplate(id: string): Promise<void>;
  incrementTemplateUsage(id: string): Promise<void>;

  // Reports
  getReports(userId: string): Promise<Report[]>;
  getReport(id: string): Promise<Report | undefined>;
  createReport(report: InsertReport): Promise<Report>;
  updateReport(id: string, updates: Partial<Report>): Promise<Report>;
  deleteReport(id: string): Promise<void>;
  getReportsByStatus(userId: string, status: string): Promise<Report[]>;

  // User Behavior
  logUserBehavior(behavior: InsertUserBehavior): Promise<UserBehavior>;
  getUserBehavior(userId: string, limit?: number): Promise<UserBehavior[]>;
  getBehaviorAnalytics(userId: string): Promise<any>;

  // Schedules
  getSchedules(userId: string): Promise<Schedule[]>;
  getSchedule(id: string): Promise<Schedule | undefined>;
  createSchedule(schedule: InsertSchedule): Promise<Schedule>;
  updateSchedule(id: string, updates: Partial<Schedule>): Promise<Schedule>;
  deleteSchedule(id: string): Promise<void>;
  getActiveSchedules(): Promise<Schedule[]>;
  updateScheduleLastRun(id: string, lastRunAt: Date, nextRunAt?: Date): Promise<void>;

  // Analytics
  getDashboardStats(userId: string): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserPreferences(userId: string, preferences: any): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ preferences })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getIntegrations(userId: string): Promise<Integration[]> {
    return await db
      .select()
      .from(integrations)
      .where(eq(integrations.userId, userId))
      .orderBy(desc(integrations.createdAt));
  }

  async getIntegration(id: string): Promise<Integration | undefined> {
    const [integration] = await db.select().from(integrations).where(eq(integrations.id, id));
    return integration || undefined;
  }

  async createIntegration(integration: InsertIntegration): Promise<Integration> {
    const [newIntegration] = await db.insert(integrations).values(integration).returning();
    return newIntegration;
  }

  async updateIntegration(id: string, updates: Partial<Integration>): Promise<Integration> {
    const [integration] = await db
      .update(integrations)
      .set(updates)
      .where(eq(integrations.id, id))
      .returning();
    return integration;
  }

  async deleteIntegration(id: string): Promise<void> {
    await db.delete(integrations).where(eq(integrations.id, id));
  }

  async getProjects(userId: string): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(desc(projects.createdAt));
  }

  async getProjectsByIntegration(integrationId: string): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.integrationId, integrationId))
      .orderBy(desc(projects.createdAt));
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db.insert(projects).values(project).returning();
    return newProject;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    const [project] = await db
      .update(projects)
      .set(updates)
      .where(eq(projects.id, id))
      .returning();
    return project;
  }

  async deleteProject(id: string): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  async getReportTemplates(userId: string): Promise<ReportTemplate[]> {
    return await db
      .select()
      .from(reportTemplates)
      .where(eq(reportTemplates.userId, userId))
      .orderBy(desc(reportTemplates.usageCount));
  }

  async getReportTemplate(id: string): Promise<ReportTemplate | undefined> {
    const [template] = await db.select().from(reportTemplates).where(eq(reportTemplates.id, id));
    return template || undefined;
  }

  async createReportTemplate(template: InsertReportTemplate): Promise<ReportTemplate> {
    const [newTemplate] = await db.insert(reportTemplates).values(template).returning();
    return newTemplate;
  }

  async updateReportTemplate(id: string, updates: Partial<ReportTemplate>): Promise<ReportTemplate> {
    const [template] = await db
      .update(reportTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(reportTemplates.id, id))
      .returning();
    return template;
  }

  async deleteReportTemplate(id: string): Promise<void> {
    await db.delete(reportTemplates).where(eq(reportTemplates.id, id));
  }

  async incrementTemplateUsage(id: string): Promise<void> {
    await db
      .update(reportTemplates)
      .set({ usageCount: sql`${reportTemplates.usageCount} + 1` })
      .where(eq(reportTemplates.id, id));
  }

  async getReports(userId: string): Promise<Report[]> {
    return await db
      .select()
      .from(reports)
      .where(eq(reports.userId, userId))
      .orderBy(desc(reports.createdAt));
  }

  async getReport(id: string): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.id, id));
    return report || undefined;
  }

  async createReport(report: InsertReport): Promise<Report> {
    const [newReport] = await db.insert(reports).values(report).returning();
    return newReport;
  }

  async updateReport(id: string, updates: Partial<Report>): Promise<Report> {
    const [report] = await db
      .update(reports)
      .set(updates)
      .where(eq(reports.id, id))
      .returning();
    return report;
  }

  async deleteReport(id: string): Promise<void> {
    await db.delete(reports).where(eq(reports.id, id));
  }

  async getReportsByStatus(userId: string, status: string): Promise<Report[]> {
    return await db
      .select()
      .from(reports)
      .where(and(eq(reports.userId, userId), eq(reports.status, status)))
      .orderBy(desc(reports.createdAt));
  }

  async logUserBehavior(behavior: InsertUserBehavior): Promise<UserBehavior> {
    const [newBehavior] = await db.insert(userBehavior).values(behavior).returning();
    return newBehavior;
  }

  async getUserBehavior(userId: string, limit: number = 100): Promise<UserBehavior[]> {
    return await db
      .select()
      .from(userBehavior)
      .where(eq(userBehavior.userId, userId))
      .orderBy(desc(userBehavior.timestamp))
      .limit(limit);
  }

  async getBehaviorAnalytics(userId: string): Promise<any> {
    // Simple analytics - can be expanded with more complex ML
    const behaviors = await this.getUserBehavior(userId, 1000);
    
    const actionCounts = behaviors.reduce((acc, b) => {
      acc[b.action] = (acc[b.action] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const mostUsedTemplate = behaviors
      .filter(b => b.action === 'template_use' && b.entityId)
      .reduce((acc, b) => {
        acc[b.entityId!] = (acc[b.entityId!] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    return {
      actionCounts,
      mostUsedTemplate: Object.keys(mostUsedTemplate)[0],
      totalActions: behaviors.length,
      optimalSendTime: "Tuesday 10AM", // Simplified ML insight
      popularContent: "Bug Fixes",
      recommendation: "Add milestone tracking"
    };
  }

  async getSchedules(userId: string): Promise<Schedule[]> {
    return await db
      .select()
      .from(schedules)
      .where(eq(schedules.userId, userId))
      .orderBy(desc(schedules.createdAt));
  }

  async getSchedule(id: string): Promise<Schedule | undefined> {
    const [schedule] = await db.select().from(schedules).where(eq(schedules.id, id));
    return schedule || undefined;
  }

  async createSchedule(schedule: InsertSchedule): Promise<Schedule> {
    const [newSchedule] = await db.insert(schedules).values(schedule).returning();
    return newSchedule;
  }

  async updateSchedule(id: string, updates: Partial<Schedule>): Promise<Schedule> {
    const [schedule] = await db
      .update(schedules)
      .set(updates)
      .where(eq(schedules.id, id))
      .returning();
    return schedule;
  }

  async deleteSchedule(id: string): Promise<void> {
    await db.delete(schedules).where(eq(schedules.id, id));
  }

  async getActiveSchedules(): Promise<Schedule[]> {
    return await db
      .select()
      .from(schedules)
      .where(eq(schedules.isActive, true));
  }

  async updateScheduleLastRun(id: string, lastRunAt: Date, nextRunAt?: Date): Promise<void> {
    await db
      .update(schedules)
      .set({ lastRunAt, nextRunAt })
      .where(eq(schedules.id, id));
  }

  async getDashboardStats(userId: string): Promise<any> {
    const [activeProjects] = await db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(and(eq(projects.userId, userId), eq(projects.status, 'active')));

    const [totalReports] = await db
      .select({ count: sql<number>`count(*)` })
      .from(reports)
      .where(eq(reports.userId, userId));

    const [deliveredReports] = await db
      .select({ count: sql<number>`count(*)` })
      .from(reports)
      .where(and(eq(reports.userId, userId), eq(reports.status, 'delivered')));

    const automationRate = totalReports.count > 0 
      ? Math.round((deliveredReports.count / totalReports.count) * 100)
      : 0;

    return {
      activeProjects: activeProjects.count,
      reportsGenerated: totalReports.count,
      automationRate,
      timeSaved: "24h" // Simplified metric
    };
  }
}

export const storage = new DatabaseStorage();
