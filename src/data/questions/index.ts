import { BankQuestion } from '../../types/lms';
import { CERT_WRITTEN_QUESTIONS } from './certWritten';
import { M1P1_QUESTIONS } from './m1p1';
import { M1P2_QUESTIONS } from './m1p2';
import { M1P3_QUESTIONS } from './m1p3';
import { M1P4_QUESTIONS } from './m1p4';
import { M1P5_QUESTIONS } from './m1p5';
import { M1P6_QUESTIONS } from './m1p6';
import { M2P1_QUESTIONS } from './m2p1';
import { M2P2_QUESTIONS } from './m2p2';
import { M2P3_QUESTIONS } from './m2p3';
import { M2P4_QUESTIONS } from './m2p4';
import { M2P5_QUESTIONS } from './m2p5';
import { M3P1_QUESTIONS } from './m3p1';
import { M3P2_QUESTIONS } from './m3p2';
import { M3P3_QUESTIONS } from './m3p3';
import { M3P4_QUESTIONS } from './m3p4';
import { M3P5_QUESTIONS } from './m3p5';
import { M3P6_QUESTIONS } from './m3p6';
import { M4P1_QUESTIONS } from './m4p1';
import { M4P2_QUESTIONS } from './m4p2';
import { M4P3_QUESTIONS } from './m4p3';
import { M4P4_QUESTIONS } from './m4p4';
import { M5P1_QUESTIONS } from './m5p1';
import { M5P2_QUESTIONS } from './m5p2';
import { M5P3_QUESTIONS } from './m5p3';
import { M5P4_QUESTIONS } from './m5p4';
import { M5P5_QUESTIONS } from './m5p5';
import { M6P1_QUESTIONS } from './m6p1';
import { M6P2_QUESTIONS } from './m6p2';
import { M6P3_QUESTIONS } from './m6p3';
import { M6P4_QUESTIONS } from './m6p4';
import { M7P1_QUESTIONS } from './m7p1';
import { M7P2_QUESTIONS } from './m7p2';
import { M7P3_QUESTIONS } from './m7p3';
import { M7P4_QUESTIONS } from './m7p4';
import { M7P5_QUESTIONS } from './m7p5';
import { M8P1_QUESTIONS } from './m8p1';
import { M8P2_QUESTIONS } from './m8p2';
import { M8P3_QUESTIONS } from './m8p3';
import { M8P4_QUESTIONS } from './m8p4';

export const QUESTION_BANKS: Record<string, BankQuestion[]> = {
  'm1-p1': M1P1_QUESTIONS,
  'm1-p2': M1P2_QUESTIONS,
  'm1-p3': M1P3_QUESTIONS,
  'm1-p4': M1P4_QUESTIONS,
  'm1-p5': M1P5_QUESTIONS,
  'm1-p6': M1P6_QUESTIONS,
  'm2-p1': M2P1_QUESTIONS,
  'm2-p2': M2P2_QUESTIONS,
  'm2-p3': M2P3_QUESTIONS,
  'm2-p4': M2P4_QUESTIONS,
  'm2-p5': M2P5_QUESTIONS,
  'm3-p1': M3P1_QUESTIONS,
  'm3-p2': M3P2_QUESTIONS,
  'm3-p3': M3P3_QUESTIONS,
  'm3-p4': M3P4_QUESTIONS,
  'm3-p5': M3P5_QUESTIONS,
  'm3-p6': M3P6_QUESTIONS,
  'm4-p1': M4P1_QUESTIONS,
  'm4-p2': M4P2_QUESTIONS,
  'm4-p3': M4P3_QUESTIONS,
  'm4-p4': M4P4_QUESTIONS,
  'm5-p1': M5P1_QUESTIONS,
  'm5-p2': M5P2_QUESTIONS,
  'm5-p3': M5P3_QUESTIONS,
  'm5-p4': M5P4_QUESTIONS,
  'm5-p5': M5P5_QUESTIONS,
  'm6-p1': M6P1_QUESTIONS,
  'm6-p2': M6P2_QUESTIONS,
  'm6-p3': M6P3_QUESTIONS,
  'm6-p4': M6P4_QUESTIONS,
  'm7-p1': M7P1_QUESTIONS,
  'm7-p2': M7P2_QUESTIONS,
  'm7-p3': M7P3_QUESTIONS,
  'm7-p4': M7P4_QUESTIONS,
  'm7-p5': M7P5_QUESTIONS,
  'm8-p1': M8P1_QUESTIONS,
  'm8-p2': M8P2_QUESTIONS,
  'm8-p3': M8P3_QUESTIONS,
  'm8-p4': M8P4_QUESTIONS,
  'cert-written': CERT_WRITTEN_QUESTIONS,
};
