import {
  BadgeCheck,
  Camera,
  CloudUpload,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Eye,
  Globe,
  Hand,
  Image,
  Link2,
  ListChecks,
  MapPin,
  Menu,
  MessageCircle,
  MessagesSquare,
  Palette,
  PencilLine,
  Printer,
  QrCode,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react'
import type { SetupStep } from '@/lib/config/setup'
import type { MessageKey } from '@/lib/i18n'

/*
 * The written step guides (Phase 10, Stage D; master prompt 9–10). The words live in lib/i18n/messages/*
 * as `setup.guide.<STEP>.<n>` (one action per line, ELI10, another app's English button quoted with its meaning).
 * Checked against the official help pages of Google, Facebook and Instagram on SETUP_GUIDES_CHECKED_ON, and of
 * WhatsApp (the WhatsApp Business step, competitor features stage 26) on its own date (guideCheckedOn()).
 * Each line has an icon instead of a screenshot of another company's app.
 */

export const SETUP_STEP_ICONS: Record<SetupStep, LucideIcon> = {
  WEBSITE: Globe,
  GOOGLE_PROFILE: MapPin,
  FACEBOOK: ThumbsUp,
  INSTAGRAM: Camera,
  REVIEW_QR: QrCode,
  WHATSAPP: MessageCircle,
}

export const SETUP_GUIDES: Record<SetupStep, readonly LucideIcon[]> = {
  WEBSITE: [PencilLine, Palette, Eye, BadgeCheck, Globe],
  GOOGLE_PROFILE: [Search, Hand, Store, ClipboardPaste, ListChecks, BadgeCheck, Share2],
  FACEBOOK: [Smartphone, PencilLine, ListChecks, CheckCircle2, Image, Link2],
  INSTAGRAM: [Smartphone, Menu, ListChecks, Store, ThumbsUp, Link2],
  REVIEW_QR: [MapPin, Star, Copy, ClipboardPaste, Printer],
  // Competitor features stage 26: checked against WhatsApp's help pages (faq.whatsapp.com).
  WHATSAPP: [Smartphone, CloudUpload, Hand, ShieldCheck, Store, ListChecks, MessagesSquare, Save],
}

/** Message key of guide line n (1-based). */
export const guideKey = (step: SetupStep, n: number) => `setup.guide.${step}.${n}` as MessageKey
