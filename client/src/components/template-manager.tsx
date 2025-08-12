import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Edit, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

interface Template {
  id: string;
  name: string;
  usageCount: number;
}

interface TemplateManagerProps {
  templates?: Template[];
  isLoading: boolean;
  onInteraction: (action: string, templateId?: string, metadata?: any) => void;
}

export default function TemplateManager({ templates, isLoading, onInteraction }: TemplateManagerProps) {
  const getTemplateIcon = (index: number) => {
    const colors = [
      "bg-blue-100 text-blue-600",
      "bg-green-100 text-green-600", 
      "bg-purple-100 text-purple-600",
      "bg-orange-100 text-orange-600"
    ];
    return colors[index % colors.length];
  };

  const handleTemplateEdit = (templateId: string) => {
    onInteraction('template_edit_click', templateId);
  };

  const handleTemplateDelete = (templateId: string) => {
    onInteraction('template_delete_click', templateId);
  };

  const handleTemplateUse = (templateId: string, templateName: string) => {
    onInteraction('template_use', templateId, { name: templateName });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-24" />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-6">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Report Templates</CardTitle>
          <Link href="/templates">
            <Button 
              size="sm" 
              className="bg-primary-500 hover:bg-primary-600 text-white"
              onClick={() => onInteraction('new_template_click')}
            >
              New Template
            </Button>
          </Link>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {templates && templates.length > 0 ? (
          templates.slice(0, 4).map((template, index) => (
            <div
              key={template.id}
              className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => handleTemplateUse(template.id, template.name)}
            >
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getTemplateIcon(index)}`}>
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{template.name}</p>
                  <p className="text-xs text-gray-600">Used {template.usageCount} times</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  className="text-gray-400 hover:text-gray-600 p-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTemplateEdit(template.id);
                  }}
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  className="text-gray-400 hover:text-red-600 p-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTemplateDelete(template.id);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📄</div>
            <p className="text-gray-600 mb-4">No templates created</p>
            <Link href="/templates">
              <Button 
                size="sm" 
                className="bg-primary-500 hover:bg-primary-600"
                onClick={() => onInteraction('create_first_template_click')}
              >
                Create Template
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
