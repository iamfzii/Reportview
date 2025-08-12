import { storage } from "../storage";
import type { Integration, InsertProject } from "@shared/schema";

export type IntegrationType = "trello" | "asana" | "github";

interface AuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authUrl: string;
  tokenUrl: string;
}

class IntegrationsService {
  private configs: Record<IntegrationType, AuthConfig> = {
    trello: {
      clientId: process.env.TRELLO_CLIENT_ID || "",
      clientSecret: process.env.TRELLO_CLIENT_SECRET || "",
      redirectUri: process.env.TRELLO_REDIRECT_URI || "",
      authUrl: "https://trello.com/1/authorize",
      tokenUrl: "https://trello.com/1/OAuthGetAccessToken"
    },
    asana: {
      clientId: process.env.ASANA_CLIENT_ID || "",
      clientSecret: process.env.ASANA_CLIENT_SECRET || "",
      redirectUri: process.env.ASANA_REDIRECT_URI || "",
      authUrl: "https://app.asana.com/-/oauth_authorize",
      tokenUrl: "https://app.asana.com/-/oauth_token"
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID || "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
      redirectUri: process.env.GITHUB_REDIRECT_URI || "",
      authUrl: "https://github.com/login/oauth/authorize",
      tokenUrl: "https://github.com/login/oauth/access_token"
    }
  };

  async getAuthUrl(type: IntegrationType): Promise<string> {
    const config = this.configs[type];
    if (!config) {
      throw new Error(`Unsupported integration type: ${type}`);
    }

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      scope: this.getScopes(type)
    });

    return `${config.authUrl}?${params.toString()}`;
  }

  async handleCallback(type: IntegrationType, code: string, userId: string): Promise<Integration> {
    const config = this.configs[type];
    const tokenData = await this.exchangeCodeForToken(type, code);
    
    // Get user info from the integration
    const userInfo = await this.getUserInfo(type, tokenData.access_token);
    
    const integrationData = {
      userId,
      type,
      name: userInfo.name || `${type} Integration`,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      externalId: userInfo.id,
      metadata: userInfo,
      isActive: true
    };

    return await storage.createIntegration(integrationData);
  }

  private async exchangeCodeForToken(type: IntegrationType, code: string): Promise<any> {
    const config = this.configs[type];
    
    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.redirectUri
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to exchange code for token: ${response.statusText}`);
    }

    return await response.json();
  }

  private async getUserInfo(type: IntegrationType, accessToken: string): Promise<any> {
    let apiUrl = "";
    let headers: Record<string, string> = {
      "Authorization": `Bearer ${accessToken}`
    };

    switch (type) {
      case "trello":
        apiUrl = "https://api.trello.com/1/members/me";
        break;
      case "asana":
        apiUrl = "https://app.asana.com/api/1.0/users/me";
        break;
      case "github":
        apiUrl = "https://api.github.com/user";
        break;
    }

    const response = await fetch(apiUrl, { headers });
    if (!response.ok) {
      throw new Error(`Failed to get user info: ${response.statusText}`);
    }

    return await response.json();
  }

  async syncProjects(integration: Integration): Promise<any[]> {
    const projects = await this.fetchProjects(integration);
    const syncedProjects = [];

    for (const projectData of projects) {
      const existingProject = await storage.getProjectsByIntegration(integration.id);
      const existing = existingProject.find(p => p.externalId === projectData.id);

      if (!existing) {
        const newProject: InsertProject = {
          userId: integration.userId,
          integrationId: integration.id,
          name: projectData.name,
          externalId: projectData.id,
          description: projectData.description,
          status: "active",
          metadata: projectData
        };
        
        const created = await storage.createProject(newProject);
        syncedProjects.push(created);
      } else {
        // Update existing project
        await storage.updateProject(existing.id, {
          name: projectData.name,
          description: projectData.description,
          metadata: projectData,
          lastUpdatedAt: new Date()
        });
        syncedProjects.push(existing);
      }
    }

    // Update last sync time
    await storage.updateIntegration(integration.id, { lastSyncAt: new Date() });

    return syncedProjects;
  }

  private async fetchProjects(integration: Integration): Promise<any[]> {
    let apiUrl = "";
    const headers = {
      "Authorization": `Bearer ${integration.accessToken}`
    };

    switch (integration.type) {
      case "trello":
        apiUrl = "https://api.trello.com/1/members/me/boards";
        break;
      case "asana":
        apiUrl = "https://app.asana.com/api/1.0/projects";
        break;
      case "github":
        apiUrl = "https://api.github.com/user/repos";
        break;
    }

    const response = await fetch(apiUrl, { headers });
    if (!response.ok) {
      throw new Error(`Failed to fetch projects: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.data || [];
  }

  async fetchProjectData(integration: Integration, projectExternalId: string): Promise<any> {
    // Fetch detailed project data for report generation
    let apiUrl = "";
    const headers = {
      "Authorization": `Bearer ${integration.accessToken}`
    };

    switch (integration.type) {
      case "trello":
        apiUrl = `https://api.trello.com/1/boards/${projectExternalId}/cards`;
        break;
      case "asana":
        apiUrl = `https://app.asana.com/api/1.0/projects/${projectExternalId}/tasks`;
        break;
      case "github":
        // For GitHub, we need to parse owner/repo from external ID
        apiUrl = `https://api.github.com/repos/${projectExternalId}/issues`;
        break;
    }

    const response = await fetch(apiUrl, { headers });
    if (!response.ok) {
      throw new Error(`Failed to fetch project data: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.data || [];
  }

  private getScopes(type: IntegrationType): string {
    switch (type) {
      case "trello":
        return "read";
      case "asana":
        return "default";
      case "github":
        return "repo";
      default:
        return "";
    }
  }
}

export const integrationsService = new IntegrationsService();
