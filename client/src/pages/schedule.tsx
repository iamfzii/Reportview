import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Clock, Users, Trash2, Edit, Power, PowerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/sidebar";
import type { Schedule, InsertSchedule, ReportTemplate } from "@shared/schema";

const CURRENT_USER_ID = "user-123";

const scheduleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  templateId: z.string().optional(),
  cronExpression: z.string().min(1, "Schedule is required"),
  recipients: z.array(z.object({
    email: z.string().email("Invalid email"),
    name: z.string().optional(),
  })).min(1, "At least one recipient is required"),
  isActive: z.boolean().default(true),
});

type ScheduleFormData = z.infer<typeof scheduleSchema>;

const cronPresets = [
  { label: "Daily at 9 AM", value: "0 9 * * *" },
  { label: "Weekly on Monday at 9 AM", value: "0 9 * * 1" },
  { label: "Monthly on 1st at 9 AM", value: "0 9 1 * *" },
  { label: "Every 3 days at 9 AM", value: "0 9 */3 * *" },
  { label: "Weekdays at 9 AM", value: "0 9 * * 1-5" },
];

function formatCronExpression(cron: string): string {
  const preset = cronPresets.find(p => p.value === cron);
  if (preset) return preset.label;
  
  // Basic cron parsing for display
  const parts = cron.split(' ');
  if (parts.length >= 5) {
    const [minute, hour, day, month, dayOfWeek] = parts;
    if (day === '*' && month === '*' && dayOfWeek === '*') {
      return `Daily at ${hour}:${minute.padStart(2, '0')}`;
    }
    if (day === '*' && month === '*' && dayOfWeek !== '*') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return `Weekly on ${days[parseInt(dayOfWeek)]} at ${hour}:${minute.padStart(2, '0')}`;
    }
  }
  return cron;
}

export default function SchedulePage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [recipients, setRecipients] = useState([{ email: "", name: "" }]);
  const { toast } = useToast();

  const { data: schedules = [], isLoading: schedulesLoading } = useQuery<Schedule[]>({
    queryKey: ['/api/schedules', CURRENT_USER_ID],
  });

  const { data: templates = [] } = useQuery<ReportTemplate[]>({
    queryKey: ['/api/templates', CURRENT_USER_ID],
  });

  const createScheduleMutation = useMutation({
    mutationFn: (data: InsertSchedule) => apiRequest('/api/schedules', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schedules'] });
      setIsCreateDialogOpen(false);
      setEditingSchedule(null);
      setRecipients([{ email: "", name: "" }]);
      toast({ title: "Schedule created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create schedule", variant: "destructive" });
    },
  });

  const updateScheduleMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<Schedule>) => 
      apiRequest(`/api/schedules/${id}`, 'PATCH', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schedules'] });
      setIsCreateDialogOpen(false);
      setEditingSchedule(null);
      setRecipients([{ email: "", name: "" }]);
      toast({ title: "Schedule updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update schedule", variant: "destructive" });
    },
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/schedules/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schedules'] });
      toast({ title: "Schedule deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete schedule", variant: "destructive" });
    },
  });

  const form = useForm<ScheduleFormData>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      name: "",
      templateId: "none",
      cronExpression: "",
      recipients: [{ email: "", name: "" }],
      isActive: true,
    },
  });

  const handleCreateSchedule = (data: ScheduleFormData) => {
    console.log("Form submitted with data:", data);
    const scheduleData: InsertSchedule = {
      ...data,
      userId: CURRENT_USER_ID,
      templateId: data.templateId === "none" ? undefined : data.templateId,
      recipients: data.recipients.filter(r => r.email),
    };
    console.log("Processed schedule data:", scheduleData);
    
    if (editingSchedule) {
      updateScheduleMutation.mutate({
        id: editingSchedule.id,
        ...scheduleData,
      });
    } else {
      createScheduleMutation.mutate(scheduleData);
    }
  };

  const handleEditSchedule = (schedule: Schedule) => {
    setEditingSchedule(schedule);
    setIsCreateDialogOpen(true);
    const scheduleRecipients = Array.isArray(schedule.recipients) ? schedule.recipients : [];
    setRecipients(scheduleRecipients.length > 0 ? scheduleRecipients : [{ email: "", name: "" }]);
    form.reset({
      name: schedule.name,
      templateId: schedule.templateId || "none",
      cronExpression: schedule.cronExpression,
      recipients: scheduleRecipients,
      isActive: schedule.isActive ?? true,
    });
  };

  const handleToggleActive = (schedule: Schedule) => {
    updateScheduleMutation.mutate({
      id: schedule.id,
      isActive: !schedule.isActive,
    });
  };

  const addRecipient = () => {
    setRecipients([...recipients, { email: "", name: "" }]);
  };

  const removeRecipient = (index: number) => {
    const newRecipients = recipients.filter((_, i) => i !== index);
    setRecipients(newRecipients.length > 0 ? newRecipients : [{ email: "", name: "" }]);
  };

  const updateRecipient = (index: number, field: keyof typeof recipients[0], value: string) => {
    const newRecipients = [...recipients];
    newRecipients[index] = { ...newRecipients[index], [field]: value };
    setRecipients(newRecipients);
    form.setValue('recipients', newRecipients);
  };

  const resetForm = () => {
    form.reset({
      name: "",
      templateId: "none",
      cronExpression: "",
      recipients: [{ email: "", name: "" }],
      isActive: true,
    });
    setEditingSchedule(null);
    setRecipients([{ email: "", name: "" }]);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar currentPath="/schedule" />
      
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Schedule</h1>
              <p className="text-gray-600">Manage automated report delivery schedules</p>
            </div>
            <div className="flex items-center space-x-4">
              <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
                setIsCreateDialogOpen(open);
                if (!open) resetForm();
              }}>
                <DialogTrigger asChild>
                  <Button className="bg-primary-500 hover:bg-primary-600 text-white">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Schedule
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingSchedule ? "Edit Schedule" : "Create New Schedule"}
                  </DialogTitle>
                  <DialogDescription>
                    Set up automated report delivery with custom timing and recipients
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleCreateSchedule)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Schedule Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Weekly Executive Report" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="templateId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Report Template (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select template or create on-demand" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">No template (create on-demand)</SelectItem>
                              {templates.map((template) => (
                                <SelectItem key={template.id} value={template.id}>
                                  {template.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="cronExpression"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Schedule</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose frequency" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {cronPresets.map((preset) => (
                                <SelectItem key={preset.value} value={preset.value}>
                                  {preset.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Or enter custom cron expression
                          </FormDescription>
                          <FormControl>
                            <Input 
                              placeholder="0 9 * * 1 (Custom cron expression)"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-4">
                      <FormLabel>Recipients</FormLabel>
                      {recipients.map((recipient, index) => (
                        <div key={index} className="flex gap-3 items-end">
                          <div className="flex-1">
                            <Input
                              placeholder="recipient@company.com"
                              value={recipient.email}
                              onChange={(e) => updateRecipient(index, 'email', e.target.value)}
                            />
                          </div>
                          <div className="flex-1">
                            <Input
                              placeholder="Name (optional)"
                              value={recipient.name}
                              onChange={(e) => updateRecipient(index, 'name', e.target.value)}
                            />
                          </div>
                          {recipients.length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => removeRecipient(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addRecipient}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Recipient
                      </Button>
                    </div>

                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Active</FormLabel>
                            <FormDescription>
                              Enable this schedule to start automatic delivery
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => {
                        setIsCreateDialogOpen(false);
                        resetForm();
                      }}>
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={createScheduleMutation.isPending || updateScheduleMutation.isPending}
                        className="bg-primary-500 hover:bg-primary-600"
                      >
                        {(createScheduleMutation.isPending || updateScheduleMutation.isPending) ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            {editingSchedule ? "Updating..." : "Creating..."}
                          </>
                        ) : (
                          editingSchedule ? "Update Schedule" : "Create Schedule"
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
              </Dialog>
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

        {/* Main Content */}
        <main className="p-6">
          {schedulesLoading ? (
            <div className="grid gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : schedules.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No schedules yet</h3>
                <p className="text-gray-600 mb-6">
                  Create your first automated report schedule to start delivering insights on autopilot
                </p>
                <Button 
                  onClick={() => setIsCreateDialogOpen(true)}
                  className="bg-primary-500 hover:bg-primary-600 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Schedule
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {schedules.map((schedule) => (
                <Card key={schedule.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-lg">{schedule.name}</CardTitle>
                          <Badge variant={schedule.isActive ? "default" : "secondary"}>
                            {schedule.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <CardDescription className="flex items-center gap-4 text-sm">
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatCronExpression(schedule.cronExpression)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {Array.isArray(schedule.recipients) ? schedule.recipients.length : 0} recipients
                          </span>
                          {schedule.lastRunAt && (
                            <span className="text-gray-500">
                              Last run: {new Date(schedule.lastRunAt).toLocaleDateString()}
                            </span>
                          )}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleToggleActive(schedule)}
                          title={schedule.isActive ? "Deactivate" : "Activate"}
                        >
                          {schedule.isActive ? (
                            <PowerOff className="h-4 w-4" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEditSchedule(schedule)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteScheduleMutation.mutate(schedule.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {schedule.templateId && (
                        <div className="text-sm text-gray-600">
                          <span className="font-medium">Template:</span>{" "}
                          {templates.find((t) => t.id === schedule.templateId)?.name || "Unknown"}
                        </div>
                      )}
                      <div>
                        <span className="text-sm font-medium text-gray-700">Recipients:</span>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {Array.isArray(schedule.recipients) && schedule.recipients.map((recipient: any, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {recipient.name ? `${recipient.name} (${recipient.email})` : recipient.email}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {schedule.nextRunAt && (
                        <div className="text-sm text-gray-600">
                          <span className="font-medium">Next run:</span>{" "}
                          {new Date(schedule.nextRunAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}