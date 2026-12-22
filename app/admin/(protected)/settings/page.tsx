"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import { LogOut, Moon, RotateCcw, Save, Shield, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEquipora } from "@/lib/store";
import {
  profileFormSchema,
  type ProfileFormValues,
} from "@/lib/validators";

export default function AdminSettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { adminProfile, updateAdminProfile, logoutAdmin, resetDemoData } =
    useEquipora();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: adminProfile.name,
      email: adminProfile.email,
      role: adminProfile.role,
      department: adminProfile.department,
    },
  });

  const onSave = (values: ProfileFormValues) => {
    updateAdminProfile(values);
    toast.success("Admin profile updated");
  };

  const handleLogout = () => {
    logoutAdmin();
    router.replace("/admin/login");
  };

  const handleReset = () => {
    resetDemoData();
    toast.success("Preview workspace restored to default seed data");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Settings &amp; Account
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage your administrator profile, display preferences, and session.
        </p>
      </div>

      {/* Admin Profile */}
      <Card className="border border-border shadow-xs ring-0">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-secondary font-mono text-sm font-semibold text-primary">
              {adminProfile.initials}
            </span>
            <div>
              <CardTitle className="text-base">Admin Profile</CardTitle>
              <CardDescription>
                Last signed in{" "}
                {new Date(adminProfile.lastLoginAt).toLocaleString("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSave)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profName">Full Name</Label>
                <Input id="profName" {...register("name")} />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profEmail">Email Address</Label>
                <Input id="profEmail" type="email" {...register("email")} />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profRole">Role</Label>
                <Input id="profRole" {...register("role")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profDept">Department</Label>
                <Input id="profDept" {...register("department")} />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={isSubmitting}>
                <Save className="size-4" />
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card className="border border-border shadow-xs ring-0">
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>
            Switch between clinical light and dark mode themes.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={theme === "light" ? "default" : "outline"}
            onClick={() => setTheme("light")}
          >
            <Sun className="size-4" />
            Light
          </Button>
          <Button
            type="button"
            variant={theme === "dark" ? "default" : "outline"}
            onClick={() => setTheme("dark")}
          >
            <Moon className="size-4" />
            Dark
          </Button>
          <Button
            type="button"
            variant={theme === "system" ? "default" : "outline"}
            onClick={() => setTheme("system")}
          >
            System
          </Button>
        </CardContent>
      </Card>

      {/* Account & Session */}
      <Card className="border border-border shadow-xs ring-0">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-primary" />
            <CardTitle className="text-base">Session &amp; Workspace Data</CardTitle>
          </div>
          <CardDescription>
            Auth actions are abstracted for drop-in Better Auth &amp; Convex integration.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="size-4" />
            Reset Demo Data
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={handleLogout}
          >
            <LogOut className="size-4" />
            Logout of Admin Console
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
