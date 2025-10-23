'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { 
  X, 
  Upload, 
  Loader2, 
  Plus, 
  AlertCircle, 
  MapPin, 
  Github, 
  Globe, 
  FileText,
  Sparkles,
  Check,
  Briefcase,
  Save
} from 'lucide-react';
import { toast } from 'sonner';
import { updateProfileSchema } from '@/lib/validations/profile';
import type { DeveloperProfile } from '@/types';

interface ProfileEditorProps {
  initialProfile?: DeveloperProfile;
  onSave?: (profile: DeveloperProfile) => void;
}

export function ProfileEditor({ initialProfile, onSave }: ProfileEditorProps) {
  const [profile, setProfile] = useState<Partial<DeveloperProfile>>({
    bio: initialProfile?.bio || '',
    skills: initialProfile?.skills || [],
    resumeUrl: initialProfile?.resumeUrl || '',
    githubUsername: initialProfile?.githubUsername || '',
    openToWork: initialProfile?.openToWork || false,
    location: initialProfile?.location || '',
    website: initialProfile?.website || '',
  });

  const [skillInput, setSkillInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [optimisticProfile, setOptimisticProfile] = useState<Partial<DeveloperProfile> | null>(null);

  useEffect(() => {
    if (initialProfile) {
      setProfile({
        bio: initialProfile.bio || '',
        skills: initialProfile.skills || [],
        resumeUrl: initialProfile.resumeUrl || '',
        githubUsername: initialProfile.githubUsername || '',
        openToWork: initialProfile.openToWork || false,
        location: initialProfile.location || '',
        website: initialProfile.website || '',
      });
    }
  }, [initialProfile]);

  const handleInputChange = (
    field: keyof DeveloperProfile,
    value: string | boolean
  ) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleAddSkill = () => {
    const trimmedSkill = skillInput.trim();
    if (!trimmedSkill) return;
    
    if (profile.skills?.includes(trimmedSkill)) {
      toast.error('Skill already added');
      return;
    }
    
    if ((profile.skills?.length || 0) >= 50) {
      toast.error('Maximum 50 skills allowed');
      return;
    }
    
    setProfile((prev) => ({
      ...prev,
      skills: [...(prev.skills || []), trimmedSkill],
    }));
    setSkillInput('');
    
    if (fieldErrors.skills) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.skills;
        return newErrors;
      });
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setProfile((prev) => ({
      ...prev,
      skills: prev.skills?.filter((skill) => skill !== skillToRemove) || [],
    }));
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Only PDF files are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    const uploadToast = toast.loading('Uploading resume...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload/resume', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to upload resume');
      }

      setProfile((prev) => ({ ...prev, resumeUrl: data.data.url }));
      toast.success('Resume uploaded successfully', { id: uploadToast });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload resume';
      toast.error(errorMessage, { id: uploadToast });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    setFieldErrors({});

    const validation = updateProfileSchema.safeParse(profile);

    if (!validation.success) {
      const errors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) {
          errors[field] = issue.message;
        }
      });
      setFieldErrors(errors);
      toast.error('Please fix the validation errors');
      return;
    }

    setIsSaving(true);
    setOptimisticProfile(profile);
    
    const saveToast = toast.loading('Saving profile...');

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validation.data),
      });

      const data = await response.json();

      if (!response.ok) {
        setOptimisticProfile(null);
        
        if (data.error?.code === 'VALIDATION_ERROR' && data.error?.details) {
          const errors: Record<string, string> = {};
          if (Array.isArray(data.error.details)) {
            data.error.details.forEach((issue: any) => {
              const field = issue.path?.[0] as string;
              if (field && !errors[field]) {
                errors[field] = issue.message;
              }
            });
          }
          setFieldErrors(errors);
          toast.error('Validation failed. Please check your inputs.', { id: saveToast });
        } else {
          throw new Error(data.error?.message || 'Failed to save profile');
        }
        return;
      }

      if (onSave && data.data) {
        onSave(data.data);
      }
      
      setOptimisticProfile(null);
      toast.success('Profile saved successfully!', { id: saveToast });
    } catch (err) {
      setOptimisticProfile(null);
      const errorMessage = err instanceof Error ? err.message : 'Failed to save profile';
      toast.error(errorMessage, { id: saveToast });
    } finally {
      setIsSaving(false);
    }
  };

  const displayProfile = optimisticProfile || profile;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Edit Your Profile</h2>
            <p className="text-muted-foreground mt-1">
              Showcase your skills and experience to potential employers
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_450px] gap-6 lg:gap-8">
        {/* Left Column - Form Fields */}
        <div className="lg:col-span-2 space-y-6">
          {/* Bio Section */}
          <Card className="p-6 space-y-4 border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors">
                <FileText className="h-4 w-4 text-primary" />
              </div>
              <Label htmlFor="bio" className="text-lg font-semibold">About You</Label>
            </div>
            <div className="space-y-2">
              <Textarea
                id="bio"
                placeholder="Tell us about yourself, your experience, and what makes you unique..."
                value={profile.bio || ''}
                onChange={(e) => handleInputChange('bio', e.target.value)}
                maxLength={500}
                rows={5}
                className={`resize-none transition-all duration-200 ${
                  fieldErrors.bio 
                    ? 'border-destructive focus-visible:ring-destructive' 
                    : 'focus-visible:ring-primary focus-visible:ring-2'
                }`}
              />
              <div className="flex items-center justify-between">
                {fieldErrors.bio ? (
                  <div className="flex items-center gap-1 text-xs text-destructive animate-in slide-in-from-left duration-200">
                    <AlertCircle className="h-3 w-3" />
                    <span>{fieldErrors.bio}</span>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground">
                    Share your story and what you're passionate about
                  </div>
                )}
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${
                  (profile.bio?.length || 0) > 450 
                    ? 'bg-orange-100 text-orange-700' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {(profile.bio?.length || 0)}/500
                </span>
              </div>
            </div>
          </Card>

          {/* Skills Section */}
          <Card className="p-6 space-y-4 border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <Label htmlFor="skills" className="text-lg font-semibold">Skills & Technologies</Label>
              </div>
              <span className={`text-sm font-medium px-3 py-1 rounded-full transition-all duration-200 ${
                (profile.skills?.length || 0) >= 45 
                  ? 'bg-orange-100 text-orange-700 animate-pulse' 
                  : 'bg-primary/10 text-primary'
              }`}>
                {profile.skills?.length || 0}/50
              </span>
            </div>
            
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="skills"
                    placeholder="Type a skill and press Enter..."
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    className={`transition-all duration-200 ${
                      fieldErrors.skills 
                        ? 'border-destructive focus-visible:ring-destructive' 
                        : 'focus-visible:ring-primary focus-visible:ring-2'
                    }`}
                  />
                </div>
                <Button
                  type="button"
                  onClick={handleAddSkill}
                  disabled={!skillInput.trim()}
                  size="icon"
                  className="shrink-0 transition-all duration-200 hover:scale-105 active:scale-95 disabled:scale-100"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {fieldErrors.skills && (
                <div className="flex items-center gap-1 text-xs text-destructive animate-in slide-in-from-left duration-200">
                  <AlertCircle className="h-3 w-3" />
                  <span>{fieldErrors.skills}</span>
                </div>
              )}
              
              {profile.skills && profile.skills.length > 0 ? (
                <div className="flex flex-wrap gap-2 p-4 bg-gradient-to-br from-muted/30 to-muted/50 rounded-lg border border-dashed min-h-[100px]">
                  {profile.skills.map((skill, index) => (
                    <Badge 
                      key={skill} 
                      variant="secondary" 
                      className="gap-1.5 px-3 py-1.5 text-sm hover:bg-primary/20 hover:scale-105 transition-all duration-200 animate-in fade-in zoom-in cursor-default"
                      style={{ animationDelay: `${index * 30}ms` }}
                    >
                      <Check className="h-3 w-3 text-green-600" />
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="ml-1 hover:text-destructive transition-all hover:scale-125 active:scale-95"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-10 bg-gradient-to-br from-muted/20 to-muted/40 rounded-lg border-2 border-dashed">
                  <Sparkles className="h-8 w-8 text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground text-center">
                    Add your skills to showcase your expertise
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Resume Upload Section */}
          <Card className="p-6 space-y-4 border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors">
                <Upload className="h-4 w-4 text-primary" />
              </div>
              <Label htmlFor="resume" className="text-lg font-semibold">Resume</Label>
            </div>
            
            <div className="space-y-3">
              <div className="relative">
                <Input
                  id="resume"
                  type="file"
                  accept=".pdf"
                  onChange={handleResumeUpload}
                  disabled={isUploading}
                  className="cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:transition-all transition-all"
                />
                {isUploading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  </div>
                )}
              </div>
              
              {profile.resumeUrl && (
                <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg animate-in slide-in-from-bottom duration-300">
                  <div className="flex items-center justify-center w-10 h-10 bg-green-100 rounded-full shrink-0">
                    <Check className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-green-900">Resume uploaded successfully</p>
                    <a
                      href={profile.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-green-700 hover:underline inline-flex items-center gap-1 mt-0.5"
                    >
                      <FileText className="h-3 w-3" />
                      Click to view your resume
                    </a>
                  </div>
                </div>
              )}
              
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                PDF format only, maximum 5MB
              </p>
            </div>
          </Card>

          {/* Contact Information */}
          <Card className="p-6 space-y-5 border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-md">
                <Globe className="h-4 w-4 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Contact Information</h3>
            </div>

            <div className="grid gap-5">
              {/* GitHub Username */}
              <div className="space-y-2">
                <Label htmlFor="githubUsername" className="flex items-center gap-2 text-sm font-medium">
                  <Github className="h-4 w-4" />
                  GitHub Username
                </Label>
                <Input
                  id="githubUsername"
                  placeholder="octocat"
                  value={profile.githubUsername || ''}
                  onChange={(e) => handleInputChange('githubUsername', e.target.value)}
                  maxLength={39}
                  className={`transition-all duration-200 ${
                    fieldErrors.githubUsername 
                      ? 'border-destructive focus-visible:ring-destructive' 
                      : 'focus-visible:ring-primary focus-visible:ring-2'
                  }`}
                />
                {fieldErrors.githubUsername && (
                  <div className="flex items-center gap-1 text-xs text-destructive animate-in slide-in-from-left duration-200">
                    <AlertCircle className="h-3 w-3" />
                    <span>{fieldErrors.githubUsername}</span>
                  </div>
                )}
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location" className="flex items-center gap-2 text-sm font-medium">
                  <MapPin className="h-4 w-4" />
                  Location
                </Label>
                <Input
                  id="location"
                  placeholder="San Francisco, CA"
                  value={profile.location || ''}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  maxLength={100}
                  className={`transition-all duration-200 ${
                    fieldErrors.location 
                      ? 'border-destructive focus-visible:ring-destructive' 
                      : 'focus-visible:ring-primary focus-visible:ring-2'
                  }`}
                />
                {fieldErrors.location && (
                  <div className="flex items-center gap-1 text-xs text-destructive animate-in slide-in-from-left duration-200">
                    <AlertCircle className="h-3 w-3" />
                    <span>{fieldErrors.location}</span>
                  </div>
                )}
              </div>

              {/* Website */}
              <div className="space-y-2">
                <Label htmlFor="website" className="flex items-center gap-2 text-sm font-medium">
                  <Globe className="h-4 w-4" />
                  Website
                </Label>
                <Input
                  id="website"
                  type="url"
                  placeholder="https://yourwebsite.com"
                  value={profile.website || ''}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  className={`transition-all duration-200 ${
                    fieldErrors.website 
                      ? 'border-destructive focus-visible:ring-destructive' 
                      : 'focus-visible:ring-primary focus-visible:ring-2'
                  }`}
                />
                {fieldErrors.website && (
                  <div className="flex items-center gap-1 text-xs text-destructive animate-in slide-in-from-left duration-200">
                    <AlertCircle className="h-3 w-3" />
                    <span>{fieldErrors.website}</span>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Open to Work Toggle */}
          <Card className="p-6 border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Briefcase className="h-5 w-5 text-green-600" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="openToWork" className="text-base font-semibold cursor-pointer">
                    Open to Work
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Let recruiters know you're available for opportunities
                  </p>
                </div>
              </div>
              <Switch
                id="openToWork"
                checked={profile.openToWork || false}
                onCheckedChange={(checked) => handleInputChange('openToWork', checked)}
                className="data-[state=checked]:bg-green-600"
              />
            </div>
          </Card>

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full h-12 text-base font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:scale-100"
            size="lg"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save className="mr-2 h-5 w-5" />
                Save Profile
              </>
            )}
          </Button>
        </div>

        {/* Right Column - Live Preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 space-y-4">
            <Card className="p-6 bg-gradient-to-br from-primary/5 to-primary/10 border-2 border-primary/20 shadow-lg">
              <div className="flex items-center gap-2 mb-6">
                <div className="p-1.5 bg-primary/10 rounded-md">
                  <Sparkles className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold">Live Preview</h3>
              </div>
              
              <div className="space-y-5">
                {displayProfile.bio && (
                  <div className="animate-in fade-in duration-300 pb-4 border-b border-primary/10">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      Bio
                    </p>
                    <p className="text-sm leading-relaxed text-foreground/90">{displayProfile.bio}</p>
                  </div>
                )}
                
                {displayProfile.skills && displayProfile.skills.length > 0 && (
                  <div className="animate-in fade-in duration-300 pb-4 border-b border-primary/10">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Skills
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {displayProfile.skills.map((skill, index) => (
                        <Badge 
                          key={skill} 
                          variant="secondary" 
                          className="text-xs font-medium animate-in fade-in zoom-in"
                          style={{ animationDelay: `${index * 20}ms` }}
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {displayProfile.location && (
                  <div className="flex items-start gap-3 animate-in fade-in duration-300 pb-4 border-b border-primary/10">
                    <div className="p-1.5 bg-muted rounded-md shrink-0">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">Location</p>
                      <p className="text-sm text-foreground/90">{displayProfile.location}</p>
                    </div>
                  </div>
                )}
                
                {displayProfile.githubUsername && (
                  <div className="flex items-start gap-3 animate-in fade-in duration-300 pb-4 border-b border-primary/10">
                    <div className="p-1.5 bg-muted rounded-md shrink-0">
                      <Github className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">GitHub</p>
                      <p className="text-sm font-mono text-foreground/90">@{displayProfile.githubUsername}</p>
                    </div>
                  </div>
                )}
                
                {displayProfile.website && (
                  <div className="flex items-start gap-3 animate-in fade-in duration-300 pb-4 border-b border-primary/10">
                    <div className="p-1.5 bg-muted rounded-md shrink-0">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">Website</p>
                      <a
                        href={displayProfile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline block truncate font-medium"
                      >
                        {displayProfile.website}
                      </a>
                    </div>
                  </div>
                )}
                
                {displayProfile.openToWork && (
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg animate-in fade-in duration-300">
                    <div className="flex items-center justify-center w-8 h-8 bg-green-100 rounded-full shrink-0">
                      <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
                    </div>
                    <p className="text-sm font-bold text-green-700">
                      Open to Work
                    </p>
                  </div>
                )}

                {!displayProfile.bio && !displayProfile.skills?.length && !displayProfile.location && !displayProfile.githubUsername && !displayProfile.website && (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="p-4 bg-primary/5 rounded-full mb-4">
                      <Sparkles className="h-10 w-10 text-primary/40" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">
                      Your preview will appear here
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Start filling out your profile to see changes in real-time
                    </p>
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-4 bg-muted/30 border-dashed">
              <div className="flex items-start gap-3">
                <div className="text-2xl">💡</div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    Changes are saved when you click the Save Profile button
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
