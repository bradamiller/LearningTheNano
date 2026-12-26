import MDXComponents from '@theme-original/MDXComponents';
import TeacherNote from '@site/src/components/TeacherNote';
import KnowledgeCheck from '@site/src/components/KnowledgeCheck';
import {Video, Figure, PlayFigure, TreeFigure, StepFigure} from '@site/src/components/Media';
import {Block, BlockProgram, BlockShot} from '@site/src/components/Blocks';
import Reveal from '@site/src/components/Reveal';
import BlocklyView from '@site/src/components/BlocklyView';
import {
  RangefinderDashboardSim,
  LineSensorDashboardSim,
  SensorRoamSim,
} from '@site/src/components/SensorSims';
import ShapeSim from '@site/src/components/ShapeSims';
import EncoderSim, {WheelRollSim, StraightSim, SpeedSim} from '@site/src/components/EncoderSim';
import GyroHeadingSim from '@site/src/components/GyroSims';
import {LineErrorSim, LineFollowSim} from '@site/src/components/LineFollowSims';
import ProportionalStopSim, {DeadBandSim} from '@site/src/components/StopSims';
import {DriveSim, CircleSim, StopAtWallSim} from '@site/src/components/DriveSims';
import {TurnToSim, TurnMissSim, RouteSim, MazeMap} from '@site/src/components/TurnSims';
import KeysSim from '@site/src/components/KeysSim';
import FilesSim from '@site/src/components/FilesSim';
import Callout from '@site/src/components/Callout';
import OptionalExtension, {SideBySide} from '@site/src/components/OptionalExtension';
import {
  LessonHeader,
  Objectives,
  TeacherBanner,
  CardGrid,
  InfoCard,
  Decide,
} from '@site/src/components/Lesson';

// Register curriculum components globally so lesson .mdx files can use them
// as plain tags, with no per-file import lines. Same set as the LearningPython
// site, minus the printable quizzes and TODO notes, which this site doesn't
// have yet (see CLAUDE.md, "Growing into the full LearningPython shape").
export default {
  ...MDXComponents,
  TeacherNote,
  KnowledgeCheck,
  Video,
  Figure,
  PlayFigure,
  TreeFigure,
  StepFigure,
  Block,
  BlockProgram,
  BlockShot,
  BlocklyView,
  RangefinderDashboardSim,
  LineSensorDashboardSim,
  SensorRoamSim,
  ShapeSim,
  EncoderSim,
  WheelRollSim,
  StraightSim,
  SpeedSim,
  GyroHeadingSim,
  LineErrorSim,
  LineFollowSim,
  ProportionalStopSim,
  DeadBandSim,
  DriveSim,
  CircleSim,
  StopAtWallSim,
  TurnToSim,
  TurnMissSim,
  RouteSim,
  MazeMap,
  KeysSim,
  FilesSim,
  Reveal,
  Callout,
  OptionalExtension,
  SideBySide,
  LessonHeader,
  Objectives,
  TeacherBanner,
  CardGrid,
  InfoCard,
  Decide,
};
