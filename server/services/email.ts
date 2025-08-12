import { storage } from "../storage";
import nodemailer from "nodemailer";

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER || "",
        pass: process.env.SMTP_PASS || ""
      }
    });
  }

  async sendReport(reportId: string, recipients?: string[]): Promise<any> {
    const report = await storage.getReport(reportId);
    if (!report) {
      throw new Error("Report not found");
    }

    const user = await storage.getUser(report.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Use provided recipients or report recipients or user email
    const emailList = recipients || 
                     (Array.isArray(report.recipients) ? report.recipients : []) ||
                     [user.email];

    const htmlContent = this.formatReportAsHTML(report);
    const textContent = this.formatReportAsText(report);

    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: emailList.join(', '),
      subject: `📊 ${report.title}`,
      text: textContent,
      html: htmlContent,
      attachments: []
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      
      // Update report status
      await storage.updateReport(reportId, {
        status: "delivered",
        deliveredAt: new Date()
      });

      // Log behavior
      await storage.logUserBehavior({
        userId: report.userId,
        action: "report_delivered",
        entityType: "report",
        entityId: reportId,
        metadata: {
          recipients: emailList,
          messageId: info.messageId
        }
      });

      return {
        success: true,
        messageId: info.messageId,
        recipients: emailList
      };
    } catch (error) {
      console.error("Failed to send email:", error);
      
      await storage.updateReport(reportId, {
        status: "failed"
      });

      throw error;
    }
  }

  private formatReportAsHTML(report: any): string {
    const content = report.content;
    const styles = `
      <style>
        body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #1976D2 0%, #1565C0 100%); color: white; padding: 30px; border-radius: 12px; text-align: center; margin-bottom: 30px; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 700; }
        .header p { margin: 10px 0 0 0; opacity: 0.9; }
        .section { background: white; padding: 25px; margin-bottom: 20px; border-radius: 12px; border: 1px solid #e0e0e0; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .section h2 { color: #1976D2; margin-top: 0; font-size: 20px; font-weight: 600; border-bottom: 2px solid #e3f2fd; padding-bottom: 10px; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
        .stat-card { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; border-left: 4px solid #1976D2; }
        .stat-value { font-size: 24px; font-weight: bold; color: #1976D2; margin: 5px 0; }
        .stat-label { color: #666; font-size: 14px; }
        .project-item { padding: 15px; margin: 10px 0; background: #f8f9fa; border-radius: 8px; border-left: 4px solid #4caf50; }
        .project-name { font-weight: 600; color: #333; margin-bottom: 5px; }
        .project-details { color: #666; font-size: 14px; }
        .insights-list { list-style: none; padding: 0; }
        .insights-list li { padding: 10px 0; border-bottom: 1px solid #eee; }
        .insights-list li:last-child { border-bottom: none; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; border-top: 1px solid #eee; margin-top: 30px; }
        .btn { display: inline-block; padding: 12px 24px; background: #1976D2; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; margin: 10px 5px; }
        .btn:hover { background: #1565C0; }
      </style>
    `;

    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${report.title}</title>
        ${styles}
      </head>
      <body>
        <div class="header">
          <h1>${report.title}</h1>
          <p>Generated on ${new Date(report.createdAt).toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</p>
        </div>
    `;

    // Add summary stats
    if (content.data?.summary) {
      html += `
        <div class="section">
          <h2>📊 Executive Summary</h2>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value">${content.data.projects?.length || 0}</div>
              <div class="stat-label">Active Projects</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${content.data.insights?.overallCompletion || 0}%</div>
              <div class="stat-label">Completion Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${content.data.insights?.productivityScore || 0}</div>
              <div class="stat-label">Productivity Score</div>
            </div>
          </div>
        </div>
      `;
    }

    // Add project details
    if (content.data?.projects?.length > 0) {
      html += `
        <div class="section">
          <h2>🚀 Project Progress</h2>
      `;
      
      content.data.projects.forEach((project: any) => {
        html += `
          <div class="project-item">
            <div class="project-name">${project.name} (${project.type})</div>
            <div class="project-details">
              📋 ${project.totalTasks || 0} tasks • 
              ✅ ${project.completedTasks || 0} completed (${project.completionRate || 0}%) • 
              🔄 ${project.recentActivity || 0} recent updates
            </div>
          </div>
        `;
      });

      html += `</div>`;
    }

    // Add insights
    if (content.data?.insights?.recommendations?.length > 0) {
      html += `
        <div class="section">
          <h2>💡 Insights & Recommendations</h2>
          <ul class="insights-list">
      `;
      
      content.data.insights.recommendations.forEach((rec: string) => {
        html += `<li>• ${rec}</li>`;
      });

      html += `
          </ul>
        </div>
      `;
    }

    // Add footer
    html += `
        <div class="footer">
          <p>Generated by ReportFlow - Your Newsletter Automation Platform</p>
          <a href="#" class="btn">View Full Dashboard</a>
          <a href="#" class="btn">Manage Preferences</a>
        </div>
      </body>
      </html>
    `;

    return html;
  }

  private formatReportAsText(report: any): string {
    const content = report.content;
    let text = `
${report.title}
${'='.repeat(report.title.length)}

Generated on ${new Date(report.createdAt).toLocaleDateString()}

`;

    if (content.data?.summary) {
      text += `EXECUTIVE SUMMARY
-----------------
• Active Projects: ${content.data.projects?.length || 0}
• Overall Completion: ${content.data.insights?.overallCompletion || 0}%
• Productivity Score: ${content.data.insights?.productivityScore || 0}

`;
    }

    if (content.data?.projects?.length > 0) {
      text += `PROJECT PROGRESS
----------------
`;
      content.data.projects.forEach((project: any) => {
        text += `
${project.name} (${project.type})
  - Tasks: ${project.totalTasks || 0} total, ${project.completedTasks || 0} completed (${project.completionRate || 0}%)
  - Recent Activity: ${project.recentActivity || 0} updates

`;
      });
    }

    if (content.data?.insights?.recommendations?.length > 0) {
      text += `INSIGHTS & RECOMMENDATIONS
--------------------------
`;
      content.data.insights.recommendations.forEach((rec: string) => {
        text += `• ${rec}\n`;
      });
    }

    text += `
---
Generated by ReportFlow
Your Newsletter Automation Platform
    `;

    return text;
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error("SMTP connection test failed:", error);
      return false;
    }
  }
}

export const emailService = new EmailService();
