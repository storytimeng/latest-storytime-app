import type { StoryShell } from "@/lib/storyRoutes";

// Temporary extension for AuthorDto until updated from Swagger
export interface AuthorDto {
  id: string;
  firstName: string;
  lastName: string;
  penName: string;
  email: string;
  avatar?: string;
  createdAt: string;
}
// Story Form Types
export interface StoryFormData {
  id?: string;
  title: string;
  collaborate: string;
  description: string;
  content?: string;
  selectedGenres: string[];
  language: string;
  goAnonymous: boolean;
  onlyOnStorytime: boolean;
  exclusivityAgreementVersion?: string;
  exclusivityAgreementAcceptedAt?: string;
  trigger: boolean;
  copyright: boolean;
  storyStatus: string;
  coverImage?: string;
  authorNote?: string;
  giveConsent?: boolean;
  chapter?: boolean;
  episodes?: boolean;
}

export interface StoryStructure {
  hasChapters: boolean;
  hasEpisodes: boolean;
}

export interface Chapter {
  id: number;
  uuid?: string; // API's UUID for fetching full content
  title: string;
  body: string;
  episodes?: Episode[];
  createdAt?: string;
  updatedAt?: string;
  chapterNumber?: number;
  isDraft?: boolean;
}

export interface Episode {
  id: number;
  uuid?: string;
  title: string;
  body: string;
  episodeNumber?: number;
  createdAt?: string;
  updatedAt?: string;
  isDraft?: boolean;
}

export interface Part {
  id: number;
  uuid?: string; // API's UUID for fetching full content
  title: string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
  episodeNumber?: number;
  isDraft?: boolean;
}

export interface StoryFormProps {
  mode: "create" | "edit";
  initialData?: Partial<StoryFormData>;
  onSubmit: (
    data: StoryFormData,
    chapters?: Chapter[],
    parts?: Part[],
    deletedChapters?: Chapter[],
    deletedParts?: Part[],
  ) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  createdStoryId?: string | null;
  initialChapters?: Chapter[];
  initialParts?: Part[];
  // Lifted state props
  formData: StoryFormData;
  formErrors: Partial<Record<keyof StoryFormData, string>>;
  currentStep: "form" | "structure" | "writing" | "additional";
  storyStructure: StoryStructure;
  setFormData: React.Dispatch<React.SetStateAction<StoryFormData>>;
  setFormErrors: React.Dispatch<
    React.SetStateAction<Partial<Record<keyof StoryFormData, string>>>
  >;
  setCurrentStep: React.Dispatch<
    React.SetStateAction<"form" | "structure" | "writing" | "additional">
  >;
  setStoryStructure: React.Dispatch<React.SetStateAction<StoryStructure>>;
  handleFieldChange: (
    field: keyof StoryFormData,
    value: string | number | boolean | string[],
  ) => void;
  handleGenreToggle: (genre: string) => void;
  validateForm: () => boolean;
  handleStructureNext: (structure: StoryStructure) => void;
}

// Story View Types
export interface StoryViewProps {
  mode: "create" | "edit";
  storyId?: string;
  shell?: StoryShell;
}

// Modal Props Types
export interface StoryBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNext: (structure: StoryStructure) => void;
}

export interface AdditionalInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (authorNote: string, giveConsent: boolean) => void;
  onSkip: () => void;
  isLoading?: boolean;
}

// API Response Types
export interface SaveStoryResponse {
  id: string;
  success: boolean;
  message?: string;
}

// Constants
export const GENRES = [
  "Adventure",
  "Romance",
  "Mystery",
  "Fantasy",
  "Sci-Fi",
  "Thriller",
  "Drama",
  "Comedy",
  "Horror",
  "Historical",
  "Contemporary",
  "Young Adult",
  "Poetry",
  "Non-Fiction",
  "Biography",
] as const;

export const LANGUAGES = [
  "English",
  "Nigerian Pidgin",
  "Yorùbá",
  "Igbo",
  "Hausa",
  "Multilingual",
  "French",
  "Spanish",
  "German",
  "Italian",
  "Portuguese",
  "Other",
] as const;

export const STATUSES = [
  "Draft",
  "Published",
  "In Progress",
  "Completed",
  "On Hold",
] as const;

export type Genre = (typeof GENRES)[number];
export type Language = (typeof LANGUAGES)[number];
export type Status = (typeof STATUSES)[number];
