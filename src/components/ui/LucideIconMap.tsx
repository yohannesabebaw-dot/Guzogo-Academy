import React from 'react';
import {
  AlertTriangle,
  Ban,
  Banknote,
  BedDouble,
  BedSingle,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Coffee,
  Crown,
  DoorOpen,
  FileCheck2,
  FileText,
  Globe,
  Hash,
  HeartPulse,
  Home,
  Landmark,
  Leaf,
  MapPin,
  MessageSquare,
  Palette,
  Palmtree,
  Percent,
  PhoneCall,
  Plane,
  Scale,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tent,
  TicketCheck,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { LessonType } from '../../types/lms';

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  Building2,
  Briefcase,
  Plane,
  Home,
  Palmtree,
  Sparkles,
  BedDouble,
  BedSingle,
  Users,
  Crown,
  DoorOpen,
  ShieldCheck,
  Ban,
  Percent,
  Clock,
  MapPin,
  Landmark,
  HeartPulse,
  MessageSquare,
  Search,
  Banknote,
  Hash,
  Wallet,
  Server,
  TicketCheck,
  FileCheck2,
  CheckCircle2,
  FileText,
  PhoneCall,
  ShieldAlert,
  AlertTriangle,
  Globe,
  Palette,
  Coffee,
  Car,
  Leaf,
  UtensilsCrossed,
  Tent,
  Scale,
};

export const IconBadge: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-5 h-5 text-brand-blue',
}) => {
  const Comp = ICON_MAP[name] || BookOpen;
  return <Comp className={className} strokeWidth={1.85} />;
};

export const LessonTypeBadge: React.FC<{ type: LessonType }> = ({ type }) => {
  const styles: Record<LessonType, string> = {
    Concept: 'bg-brand-blue-tint text-brand-blue border-brand-border',
    Video: 'bg-brand-yellow-soft text-brand-blue border-brand-yellow',
    Reference: 'bg-white text-brand-blue border-brand-blue/40',
    'Platform Lab': 'bg-brand-blue text-white border-brand-blue',
    'Gate Quiz': 'bg-brand-yellow text-brand-blue border-brand-yellow font-bold',
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs border font-semibold ${styles[type]}`}
    >
      {type}
    </span>
  );
};
