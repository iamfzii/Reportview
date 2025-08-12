import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertUserSchema, insertIntegrationSchema, insertProjectSchema,
  insertReportTemplateSchema, insertReportSchema, insertScheduleSchema
} from "@shared/schema";
import { integrationsService } from "./services/integrations";
import { reportsService } from "./services/reports";
import { mlService } from "./services/ml";
import { emailService } from "./services/email";

export async function registerRoutes(app: Express): Promise<Server> {
  // User routes
  app.get("/api/user/:id", async (req, res) => {
    try {
      let user = await storage.getUser(req.params.id);
      if (!user) {
        // Create default user if doesn't exist
        const defaultUser = {
          id: req.params.id,
          username: "demo_user",
          email: "demo@example.com", 
          name: "Demo User",
          password: "demo_password",
          preferences: {
            emailReports: true,
            emailFailures: true,
            emailWeeklySummary: false,
            pushNotifications: true,
            preferredEmailTime: "09:00",
            timezone: "UTC",
            reportFormat: "html",
            defaultTemplate: "none"
          }
        };
        user = await storage.createUser(defaultUser);
      }
      res.json(user);
    } catch (error) {
      console.error("User creation/fetch error:", error);
      res.status(500).json({ message: "Failed to get user", error: error instanceof Error ? error.message : error });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  app.patch("/api/users/:id/preferences", async (req, res) => {
    try {
      const user = await storage.updateUserPreferences(req.params.id, req.body.preferences);
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/:userId", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats(req.params.userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get dashboard stats" });
    }
  });

  // Integration routes
  app.get("/api/integrations/:userId", async (req, res) => {
    try {
      const integrations = await storage.getIntegrations(req.params.userId);
      res.json(integrations);
    } catch (error) {
      res.status(500).json({ message: "Failed to get integrations" });
    }
  });

  app.post("/api/integrations", async (req, res) => {
    try {
      const integrationData = insertIntegrationSchema.parse(req.body);
      const integration = await storage.createIntegration(integrationData);
      res.status(201).json(integration);
    } catch (error) {
      res.status(400).json({ message: "Invalid integration data" });
    }
  });

  app.delete("/api/integrations/:id", async (req, res) => {
    try {
      await storage.deleteIntegration(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete integration" });
    }
  });

  // OAuth routes for integrations
  app.get("/api/auth/:type", async (req, res) => {
    try {
      const authUrl = await integrationsService.getAuthUrl(req.params.type as any);
      res.json({ authUrl });
    } catch (error) {
      res.status(500).json({ message: "Failed to get auth URL" });
    }
  });

  app.post("/api/auth/:type/callback", async (req, res) => {
    try {
      const { code, userId } = req.body;
      const integration = await integrationsService.handleCallback(
        req.params.type as any, 
        code, 
        userId
      );
      res.json(integration);
    } catch (error) {
      res.status(500).json({ message: "Failed to process callback" });
    }
  });

  app.post("/api/integrations/:id/sync", async (req, res) => {
    try {
      const integration = await storage.getIntegration(req.params.id);
      if (!integration) {
        return res.status(404).json({ message: "Integration not found" });
      }
      
      const projects = await integrationsService.syncProjects(integration);
      res.json({ syncedProjects: projects.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to sync projects" });
    }
  });

  // Project routes
  app.get("/api/projects/:userId", async (req, res) => {
    try {
      const projects = await storage.getProjects(req.params.userId);
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to get projects" });
    }
  });

  // Report Template routes
  app.get("/api/templates/:userId", async (req, res) => {
    try {
      const templates = await storage.getReportTemplates(req.params.userId);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to get templates" });
    }
  });

  app.post("/api/templates", async (req, res) => {
    try {
      const templateData = insertReportTemplateSchema.parse(req.body);
      const template = await storage.createReportTemplate(templateData);
      res.status(201).json(template);
    } catch (error) {
      res.status(400).json({ message: "Invalid template data" });
    }
  });

  app.patch("/api/templates/:id", async (req, res) => {
    try {
      const template = await storage.updateReportTemplate(req.params.id, req.body);
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to update template" });
    }
  });

  app.delete("/api/templates/:id", async (req, res) => {
    try {
      await storage.deleteReportTemplate(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete template" });
    }
  });

  // Report routes
  app.get("/api/reports/:userId", async (req, res) => {
    try {
      const reports = await storage.getReports(req.params.userId);
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Failed to get reports" });
    }
  });

  app.post("/api/reports", async (req, res) => {
    try {
      const reportData = insertReportSchema.parse(req.body);
      const report = await storage.createReport(reportData);
      res.status(201).json(report);
    } catch (error) {
      res.status(400).json({ message: "Invalid report data" });
    }
  });

  app.post("/api/reports/generate", async (req, res) => {
    try {
      console.log("Generate report request:", req.body);
      const { userId, templateId, title } = req.body;
      const report = await reportsService.generateReport(userId, templateId, title);
      res.json(report);
    } catch (error) {
      console.error("Report generation error:", error);
      console.error("Error stack:", error instanceof Error ? error.stack : error);
      res.status(500).json({ message: "Failed to generate report", error: error instanceof Error ? error.message : error });
    }
  });

  app.patch("/api/reports/:id", async (req, res) => {
    try {
      const report = await storage.updateReport(req.params.id, req.body);
      res.json(report);
    } catch (error) {
      res.status(500).json({ message: "Failed to update report" });
    }
  });

  // Schedule routes
  app.get("/api/schedules/:userId", async (req, res) => {
    try {
      const schedules = await storage.getSchedules(req.params.userId);
      res.json(schedules);
    } catch (error) {
      res.status(500).json({ message: "Failed to get schedules" });
    }
  });

  app.post("/api/schedules", async (req, res) => {
    try {
      console.log("Schedule request body:", req.body);
      const scheduleData = insertScheduleSchema.parse(req.body);
      console.log("Parsed schedule data:", scheduleData);
      const schedule = await storage.createSchedule(scheduleData);
      res.status(201).json(schedule);
    } catch (error) {
      console.error("Schedule creation error:", error);
      if (error instanceof Error && error.message.includes('zod')) {
        console.error("Zod validation error details:", JSON.stringify(error, null, 2));
      }
      res.status(400).json({ message: "Invalid schedule data", error: error instanceof Error ? error.message : error });
    }
  });

  app.patch("/api/schedules/:id", async (req, res) => {
    try {
      const schedule = await storage.updateSchedule(req.params.id, req.body);
      res.json(schedule);
    } catch (error) {
      res.status(500).json({ message: "Failed to update schedule" });
    }
  });

  app.delete("/api/schedules/:id", async (req, res) => {
    try {
      await storage.deleteSchedule(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete schedule" });
    }
  });

  // Analytics routes
  app.get("/api/analytics/:userId/behavior", async (req, res) => {
    try {
      const analytics = await storage.getBehaviorAnalytics(req.params.userId);
      res.json(analytics);
    } catch (error) {
      res.status(500).json({ message: "Failed to get behavior analytics" });
    }
  });

  app.post("/api/analytics/behavior", async (req, res) => {
    try {
      const { userId, action, entityType, entityId, metadata } = req.body;
      const behavior = await storage.logUserBehavior({
        userId,
        action,
        entityType,
        entityId,
        metadata: metadata || {}
      });
      res.json(behavior);
    } catch (error) {
      res.status(500).json({ message: "Failed to log behavior" });
    }
  });

  // AI Insights
  app.get("/api/ai/insights/:userId", async (req, res) => {
    try {
      const insights = await mlService.generateInsights(req.params.userId);
      res.json(insights);
    } catch (error) {
      res.status(500).json({ message: "Failed to get AI insights" });
    }
  });

  // Email routes
  app.post("/api/email/send", async (req, res) => {
    try {
      const { reportId, recipients } = req.body;
      const result = await emailService.sendReport(reportId, recipients);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to send email" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
