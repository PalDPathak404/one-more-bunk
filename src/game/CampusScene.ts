import Phaser from 'phaser';
import { playClick, playStep } from '../audio/sound';
import type { BellDestination, DayIndex, BellIndex, ScreenPhase, SubjectId } from '../logic/types';

export interface CampusSceneProps {
  phase: ScreenPhase;
  day: DayIndex;
  bell: BellIndex;
  subject: SubjectId;
  isRollCall: boolean;
  rollCallHint?: string;
  isCancelled: boolean;
  knowsCancellation: boolean;
  tutorialActive: boolean;
  interactive: boolean;
  lastFeedback: {
    id: number;
    text: string;
    tone: 'positive' | 'negative' | 'neutral';
    subtext?: string;
  } | null;
}

export interface CampusSceneCallbacks {
  onSelectDestination: (dest: BellDestination) => void;
  onWalkComplete: (dest: BellDestination) => void;
}

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

const WAYPOINTS = {
  hub: { x: 480, y: 345 },
  hostelDoor: { x: 222, y: 396 },
  classroomDoor: { x: 295, y: 244 },
  libraryDoor: { x: 678, y: 246 },
  canteenSpot: { x: 735, y: 405 },
};

export class CampusScene extends Phaser.Scene {
  private callbacks: CampusSceneCallbacks;
  private state: CampusSceneProps;

  private student!: Phaser.GameObjects.Container;
  private studentBody!: Phaser.GameObjects.Container;
  private leftLeg!: Phaser.GameObjects.Rectangle;
  private rightLeg!: Phaser.GameObjects.Rectangle;
  private leftArm!: Phaser.GameObjects.Rectangle;
  private rightArm!: Phaser.GameObjects.Rectangle;
  private studentShadow!: Phaser.GameObjects.Ellipse;

  private skyTint!: Phaser.GameObjects.Rectangle;
  private sunOrb!: Phaser.GameObjects.Arc;
  private nightStars: Phaser.GameObjects.Arc[] = [];
  private roofBell!: Phaser.GameObjects.Container;
  private leaves: { obj: Phaser.GameObjects.Ellipse; speedX: number; speedY: number; phase: number }[] = [];
  private cloudLayer: Phaser.GameObjects.Container[] = [];
  private steamPuffs: Phaser.GameObjects.Arc[] = [];
  private trees: Phaser.GameObjects.Container[] = [];
  private windowGlows: Phaser.GameObjects.Rectangle[] = [];

  private classroomBadgeText!: Phaser.GameObjects.Text;
  private classroomBadgeBg!: Phaser.GameObjects.Graphics;
  private classroomHighlight!: Phaser.GameObjects.Graphics;
  private libraryHighlight!: Phaser.GameObjects.Graphics;
  private tutorialArrow!: Phaser.GameObjects.Container;
  private classmateBubble!: Phaser.GameObjects.Container;
  private classmateBubbleText!: Phaser.GameObjects.Text;
  private canteenBubble!: Phaser.GameObjects.Container;
  private canteenBubbleTimer?: Phaser.Time.TimerEvent;

  private isWalking = false;
  private walkAnimTime = 0;
  private stepCooldown = 0;
  private idleTime = 0;
  private lastFeedbackId = -1;
  private lastLocation: 'hostel' | 'classroom' | 'library' = 'hostel';

  private classroomZone!: Phaser.GameObjects.Zone;
  private libraryZone!: Phaser.GameObjects.Zone;

  constructor(
    initialState: CampusSceneProps,
    callbacks: CampusSceneCallbacks
  ) {
    super('CampusScene');
    this.state = initialState;
    this.callbacks = callbacks;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#d8e6c8');

    // Sky horizon strip + soft atmospheric gradient
    this.drawSkyAndGround();

    // Campus buildings (2.5D extruded blocks with drop shadows, depth-sorted by y)
    this.drawClassroomBuilding();
    this.drawLibraryBuilding();
    this.drawHostelBuilding();
    this.drawCanteenFlavour();

    // Environmental storytelling: courtyard fountain/planter, benches, lamps, trees
    this.drawCourtyardDetails();
    this.drawTreesAndLampPosts();

    // Classmate NPC near classroom entrance
    this.drawClassmateNpc();

    // Player student character
    this.createStudent();

    // Tutorial floating arrow pointing to Classroom (Maths)
    this.createTutorialPointer();

    // Swinging brass bell on Classroom roof ridge
    this.roofBell = this.add.container(364, 92).setDepth(238);
    const bellG = this.add.graphics();
    bellG.fillStyle(0xd97706, 1);
    bellG.lineStyle(1.5, 0x78350f, 1);
    bellG.fillRoundedRect(-7, 0, 14, 14, { tl: 7, tr: 7, bl: 2, br: 2 });
    bellG.strokeRoundedRect(-7, 0, 14, 14, { tl: 7, tr: 7, bl: 2, br: 2 });
    bellG.fillStyle(0xfef08a, 1);
    bellG.fillCircle(0, 14, 3);
    this.roofBell.add(bellG);

    // Subtle twinkling stars (visible at night)
    const starCoords = [
      [85, 28], [180, 52], [295, 22], [415, 42], [560, 26],
      [675, 48], [840, 24], [910, 56], [495, 18], [345, 64],
    ];
    starCoords.forEach(([sx, sy]) => {
      const star = this.add.circle(sx, sy, 2, 0xfef3c7, 0).setDepth(905);
      this.nightStars.push(star);
    });

    // Gentle drifting courtyard leaves for warm living feel
    const leafColors = [0xf59e0b, 0xea580c, 0xa3e635, 0xfbbf24];
    for (let i = 0; i < 6; i++) {
      const leaf = this.add
        .ellipse(
          Math.random() * LOGICAL_WIDTH,
          140 + Math.random() * 280,
          7,
          3.5,
          leafColors[i % leafColors.length],
          0.65
        )
        .setDepth(850);
      this.leaves.push({
        obj: leaf,
        speedX: 16 + Math.random() * 14,
        speedY: 10 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Time-of-day overlay tint
    this.skyTint = this.add
      .rectangle(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, LOGICAL_WIDTH, LOGICAL_HEIGHT, 0xffd39a, 0.14)
      .setDepth(900);

    // Interactive click/tap zones
    this.setupInteractiveZones();

    // Apply initial visual state
    this.applyStateVisuals(this.state);
  }

  private drawSkyAndGround(): void {
    const skyG = this.add.graphics().setDepth(0);
    // Warm sunlit sky band
    skyG.fillStyle(0xf6e6c8, 1);
    skyG.fillRect(0, 0, LOGICAL_WIDTH, 130);
    skyG.fillStyle(0xeaf0d9, 1);
    skyG.fillRect(0, 72, LOGICAL_WIDTH, 58);

    // Rising sun orb (dawn feel on title)
    this.sunOrb = this.add.circle(790, 68, 36, 0xffc857, 0.55).setDepth(1);
    this.add.circle(790, 68, 56, 0xffdf8e, 0.22).setDepth(0);

    // Distant rolling hills / campus ridge
    const hillG = this.add.graphics().setDepth(2);
    hillG.fillStyle(0xb9cb9f, 1);
    hillG.beginPath();
    hillG.moveTo(0, 128);
    hillG.lineTo(150, 88);
    hillG.lineTo(310, 114);
    hillG.lineTo(520, 82);
    hillG.lineTo(740, 110);
    hillG.lineTo(960, 84);
    hillG.lineTo(960, 145);
    hillG.lineTo(0, 145);
    hillG.closePath();
    hillG.fillPath();

    // Soft drifting clouds
    const cloudCoords = [
      { x: 160, y: 42, s: 1.0 },
      { x: 480, y: 34, s: 0.85 },
      { x: 820, y: 48, s: 0.9 },
    ];
    cloudCoords.forEach((c) => {
      const container = this.add.container(c.x, c.y).setDepth(3);
      const cg = this.add.graphics();
      cg.fillStyle(0xffffff, 0.72);
      cg.fillCircle(0, 0, 16 * c.s);
      cg.fillCircle(18 * c.s, -4 * c.s, 14 * c.s);
      cg.fillCircle(-18 * c.s, 2 * c.s, 12 * c.s);
      cg.fillRoundedRect(-26 * c.s, 2 * c.s, 54 * c.s, 12 * c.s, 6);
      container.add(cg);
      this.cloudLayer.push(container);
    });

    // Main angled lawn (2.5D ground plane)
    const groundG = this.add.graphics().setDepth(5);
    groundG.fillStyle(0x8db274, 1);
    groundG.fillRect(0, 120, LOGICAL_WIDTH, LOGICAL_HEIGHT - 120);

    // Subtle diagonal mowed grass stripes
    groundG.fillStyle(0x84aa6b, 0.55);
    for (let x = -180; x < LOGICAL_WIDTH + 180; x += 96) {
      groundG.beginPath();
      groundG.moveTo(x, 120);
      groundG.lineTo(x + 48, 120);
      groundG.lineTo(x - 16, LOGICAL_HEIGHT);
      groundG.lineTo(x - 64, LOGICAL_HEIGHT);
      groundG.closePath();
      groundG.fillPath();
    }

    // Perimeter brick fence at back of campus
    const fenceG = this.add.graphics().setDepth(6);
    fenceG.fillStyle(0xd9ceb8, 1);
    fenceG.fillRect(0, 114, LOGICAL_WIDTH, 16);
    fenceG.fillStyle(0xbfb29b, 1);
    fenceG.fillRect(0, 128, LOGICAL_WIDTH, 4);

    // Angled sandstone walkways connecting hostel, courtyard, classroom, library, canteen
    const pathG = this.add.graphics().setDepth(10);
    // Border trim
    pathG.fillStyle(0xc2b69f, 1);
    pathG.beginPath();
    pathG.moveTo(295, 240);
    pathG.lineTo(680, 240);
    pathG.lineTo(750, 412);
    pathG.lineTo(210, 412);
    pathG.closePath();
    pathG.fillPath();

    // Inner paved stone quad
    pathG.fillStyle(0xe5ddd0, 1);
    pathG.beginPath();
    pathG.moveTo(304, 248);
    pathG.lineTo(672, 248);
    pathG.lineTo(736, 404);
    pathG.lineTo(224, 404);
    pathG.closePath();
    pathG.fillPath();

    // Central courtyard circular plaza
    pathG.fillStyle(0xcbc0aa, 1);
    pathG.fillEllipse(480, 345, 198, 72);
    pathG.fillStyle(0xede6da, 1);
    pathG.fillEllipse(480, 345, 182, 62);

    // Leading path spokes
    pathG.lineStyle(18, 0xe5ddd0, 1);
    pathG.lineBetween(480, 345, 295, 248);
    pathG.lineBetween(480, 345, 678, 248);
    pathG.lineBetween(480, 345, 222, 396);
    pathG.lineBetween(480, 345, 730, 404);

    // Subtle paving flagstone lines
    pathG.lineStyle(1, 0xd4cbb8, 0.7);
    for (let y = 266; y < 402; y += 22) {
      pathG.lineBetween(270, y, 690, y);
    }
  }

  private drawClassroomBuilding(): void {
    const x = 152;
    const y = 112;
    const w = 236;
    const h = 114;

    const g = this.add.graphics().setDepth(210);

    // Angled drop shadow
    g.fillStyle(0x1e2c1a, 0.24);
    g.beginPath();
    g.moveTo(x + 14, y + h);
    g.lineTo(x + w + 26, y + h);
    g.lineTo(x + w + 48, y + h + 28);
    g.lineTo(x + 30, y + h + 28);
    g.closePath();
    g.fillPath();

    // Right 2.5D side wall (shaded warm cream)
    g.fillStyle(0xdcd3c2, 1);
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(x + w + 28, y - 16);
    g.lineTo(x + w + 28, y + h - 14);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fillPath();

    // Front wall (crisp sunlit plaster)
    g.fillStyle(0xfaf6ee, 1);
    g.fillRect(x, y, w, h);
    g.lineStyle(2, 0x26324d, 0.9);
    g.strokeRect(x, y, w, h);

    // Terracotta-slate campus accent roof (2.5D extruded)
    g.fillStyle(0x283a5d, 1);
    g.beginPath();
    g.moveTo(x - 10, y + 6);
    g.lineTo(x + 16, y - 24);
    g.lineTo(x + w + 34, y - 24);
    g.lineTo(x + w + 8, y + 6);
    g.closePath();
    g.fillPath();

    // Roof highlight ridge
    g.fillStyle(0x3a517c, 1);
    g.beginPath();
    g.moveTo(x - 4, y + 2);
    g.lineTo(x + 18, y - 20);
    g.lineTo(x + w + 26, y - 20);
    g.lineTo(x + w + 4, y + 2);
    g.closePath();
    g.fillPath();

    // Roof trim line
    g.fillStyle(0xd97706, 1);
    g.fillRect(x - 8, y + 4, w + 16, 6);

    // Windows (2 rows)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        if (row === 1 && (col === 1 || col === 2)) continue; // doorway area
        const wx = x + 18 + col * 54;
        const wy = y + 22 + row * 40;
        const win = this.add.rectangle(wx + 16, wy + 12, 32, 24, 0x9ec4dc, 1).setDepth(212);
        win.setStrokeStyle(2, 0x283a5d, 0.8);
        this.windowGlows.push(win);
        g.lineStyle(1.5, 0xffffff, 0.55);
        g.lineBetween(wx + 5, wy + 18, wx + 15, wy + 5);
      }
    }

    // Arched doorway + steps
    g.fillStyle(0x5c3d2e, 1);
    g.fillRoundedRect(x + 98, y + 64, 42, 50, { tl: 16, tr: 16, bl: 0, br: 0 });
    g.fillStyle(0x283a5d, 1);
    g.fillRect(x + 88, y + 114, 62, 6);
    g.fillStyle(0xd5cbb8, 1);
    g.fillRect(x + 84, y + 120, 70, 6);

    // Overhead building sign
    g.fillStyle(0x14213d, 1);
    g.fillRoundedRect(x + 48, y + 50, 140, 22, 6);
    this.add
      .text(x + 118, y + 61, 'CLASSROOM  [1]', {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#faf8f4',
      })
      .setOrigin(0.5)
      .setDepth(215);

    // Interactive highlight outline
    this.classroomHighlight = this.add.graphics().setDepth(209);
    this.classroomHighlight.lineStyle(4, 0x2563eb, 0.9);
    this.classroomHighlight.strokeRoundedRect(x - 10, y - 24, w + 38, h + 38, 12);
    this.classroomHighlight.setVisible(false);

    // Dynamic subject badge above roof
    this.classroomBadgeBg = this.add.graphics().setDepth(235);
    this.classroomBadgeText = this.add
      .text(x + w / 2, y - 42, '', {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#14213d',
      })
      .setOrigin(0.5)
      .setDepth(236);
  }

  private drawLibraryBuilding(): void {
    const x = 576;
    const y = 114;
    const w = 224;
    const h = 112;

    const g = this.add.graphics().setDepth(210);

    // Drop shadow
    g.fillStyle(0x1e2c1a, 0.24);
    g.beginPath();
    g.moveTo(x + 14, y + h);
    g.lineTo(x + w + 26, y + h);
    g.lineTo(x + w + 48, y + h + 28);
    g.lineTo(x + 30, y + h + 28);
    g.closePath();
    g.fillPath();

    // Right 2.5D side wall
    g.fillStyle(0xd6c7ad, 1);
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(x + w + 26, y - 16);
    g.lineTo(x + w + 26, y + h - 14);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fillPath();

    // Front wall (warm amber-tinted cream stone)
    g.fillStyle(0xfdf7eb, 1);
    g.fillRect(x, y, w, h);
    g.lineStyle(2, 0x3b2f24, 0.85);
    g.strokeRect(x, y, w, h);

    // Warm pitched timber roof
    g.fillStyle(0xb45309, 1);
    g.beginPath();
    g.moveTo(x - 10, y + 6);
    g.lineTo(x + 16, y - 26);
    g.lineTo(x + w + 32, y - 26);
    g.lineTo(x + w + 8, y + 6);
    g.closePath();
    g.fillPath();

    // Roof highlight
    g.fillStyle(0xd97706, 1);
    g.beginPath();
    g.moveTo(x - 2, y + 2);
    g.lineTo(x + 20, y - 22);
    g.lineTo(x + w + 24, y - 22);
    g.lineTo(x + w + 4, y + 2);
    g.closePath();
    g.fillPath();

    // Tall reading room arched windows (glowing warm inside)
    for (let col = 0; col < 3; col++) {
      if (col === 1) continue;
      const wx = x + 22 + col * 72;
      const wy = y + 28;
      const win = this.add.rectangle(wx + 20, wy + 26, 38, 52, 0xffd27d, 0.92).setDepth(212);
      win.setStrokeStyle(2, 0x6b4423, 0.9);
      this.windowGlows.push(win);
      // subtle bookshelf silhouettes inside window
      g.lineStyle(2, 0xb45309, 0.35);
      g.lineBetween(wx + 6, wy + 22, wx + 34, wy + 22);
      g.lineBetween(wx + 6, wy + 38, wx + 34, wy + 38);
    }

    // Center columns + entrance door
    g.fillStyle(0xefe5d4, 1);
    g.fillRect(x + 80, y + 18, 10, 94);
    g.fillRect(x + 134, y + 18, 10, 94);
    g.fillStyle(0x4a3222, 1);
    g.fillRoundedRect(x + 94, y + 64, 36, 48, { tl: 14, tr: 14, bl: 0, br: 0 });
    g.fillStyle(0xd5cbb8, 1);
    g.fillRect(x + 76, y + 112, 72, 7);

    // Building label
    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(x + 48, y + 48, 128, 22, 6);
    this.add
      .text(x + 112, y + 59, 'LIBRARY  [2]', {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef3c7',
      })
      .setOrigin(0.5)
      .setDepth(215);

    // Project gain badge above library
    const bBg = this.add.graphics().setDepth(235);
    bBg.fillStyle(0xfef3c7, 0.96);
    bBg.fillRoundedRect(x + 50, y - 54, 124, 24, 12);
    bBg.lineStyle(2, 0xd97706, 1);
    bBg.strokeRoundedRect(x + 50, y - 54, 124, 24, 12);
    this.add
      .text(x + 112, y - 42, '+1 Project', {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#92400e',
      })
      .setOrigin(0.5)
      .setDepth(236);

    // Highlight outline
    this.libraryHighlight = this.add.graphics().setDepth(209);
    this.libraryHighlight.lineStyle(4, 0xd97706, 0.95);
    this.libraryHighlight.strokeRoundedRect(x - 10, y - 26, w + 38, h + 40, 12);
    this.libraryHighlight.setVisible(false);
  }

  private drawHostelBuilding(): void {
    const x = 66;
    const y = 330;
    const w = 148;
    const h = 92;
    const g = this.add.graphics().setDepth(420);

    // Drop shadow
    g.fillStyle(0x1e2c1a, 0.25);
    g.fillEllipse(x + w / 2 + 12, y + h + 8, w + 32, 24);

    // Side wall
    g.fillStyle(0xc5cedb, 1);
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(x + w + 22, y - 14);
    g.lineTo(x + w + 22, y + h - 10);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fillPath();

    // Front wall
    g.fillStyle(0xecf0f5, 1);
    g.fillRect(x, y, w, h);
    g.lineStyle(2, 0x26324d, 0.8);
    g.strokeRect(x, y, w, h);

    // Roof
    g.fillStyle(0x475569, 1);
    g.beginPath();
    g.moveTo(x - 6, y + 4);
    g.lineTo(x + 16, y - 16);
    g.lineTo(x + w + 26, y - 16);
    g.lineTo(x + w + 4, y + 4);
    g.closePath();
    g.fillPath();

    // Hostel windows
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 1 && c === 2) continue;
        const win = this.add
          .rectangle(x + 26 + c * 42, y + 26 + r * 34, 24, 18, 0xfde68a, 0.72)
          .setDepth(422);
        win.setStrokeStyle(1.5, 0x334155, 0.75);
        this.windowGlows.push(win);
      }
    }

    // Door
    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(x + 104, y + 52, 28, 40, { tl: 8, tr: 8, bl: 0, br: 0 });

    // Quiet label
    this.add
      .text(x + w / 2, y + h + 14, 'HOSTEL', {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#334155',
      })
      .setOrigin(0.5)
      .setDepth(425);
  }

  private drawCanteenFlavour(): void {
    const x = 708;
    const y = 352;
    const w = 166;
    const h = 76;
    const g = this.add.graphics().setDepth(420);

    // Shadow
    g.fillStyle(0x1e2c1a, 0.22);
    g.fillEllipse(x + w / 2 + 8, y + h + 8, w + 44, 26);

    // Side wall
    g.fillStyle(0xd9cfc0, 1);
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(x + w + 18, y - 12);
    g.lineTo(x + w + 18, y + h - 8);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fillPath();

    // Kiosk front wall
    g.fillStyle(0xfef9f0, 1);
    g.fillRect(x, y, w, h);
    g.lineStyle(2, 0x7c2d12, 0.75);
    g.strokeRect(x, y, w, h);

    // Striped awning (classic campus chai canteen)
    for (let i = 0; i < 6; i++) {
      g.fillStyle(i % 2 === 0 ? 0xea580c : 0xfff7ed, 1);
      g.beginPath();
      g.moveTo(x - 6 + i * 29.5, y + 8);
      g.lineTo(x + 23.5 + i * 29.5, y + 8);
      g.lineTo(x + 28 + i * 29.5, y - 14);
      g.lineTo(x - 2 + i * 29.5, y - 14);
      g.closePath();
      g.fillPath();
    }

    // Serving counter window
    g.fillStyle(0x431407, 0.88);
    g.fillRect(x + 20, y + 26, 126, 26);
    g.fillStyle(0x9a3412, 1);
    g.fillRect(x + 14, y + 52, 138, 8);

    // Little outdoor umbrella table
    g.fillStyle(0x1e2c1a, 0.2);
    g.fillEllipse(x - 26, y + 72, 34, 12);
    g.fillStyle(0x7c2d12, 1);
    g.fillRect(x - 28, y + 40, 4, 32);
    g.fillStyle(0xf59e0b, 1);
    g.fillEllipse(x - 26, y + 36, 44, 14);
    g.fillStyle(0xfef3c7, 1);
    g.fillEllipse(x - 26, y + 34, 24, 7);

    // Label
    this.add
      .text(x + w / 2, y + h + 14, 'CANTEEN (scenery)', {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#525d73',
      })
      .setOrigin(0.5)
      .setDepth(425);

    // Gentle rising chai steam particles
    for (let i = 0; i < 3; i++) {
      const puff = this.add
        .circle(x + 56 + i * 24, y + 20 - i * 8, 5 + i, 0xffffff, 0.5)
        .setDepth(430);
      this.steamPuffs.push(puff);
    }

    // Flavour tooltip bubble when clicked/hovered
    this.canteenBubble = this.add.container(x + w / 2 - 12, y - 34).setDepth(550).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(0x14213d, 0.94);
    bg.fillRoundedRect(-96, -18, 192, 32, 10);
    const txt = this.add
      .text(0, -2, 'No time for chai right now!', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#faf8f4',
      })
      .setOrigin(0.5);
    this.canteenBubble.add([bg, txt]);
  }

  private drawCourtyardDetails(): void {
    const g = this.add.graphics().setDepth(280);
    // Central sundial / planter bed in courtyard
    g.fillStyle(0xb5a68f, 1);
    g.fillEllipse(480, 345, 76, 30);
    g.fillStyle(0x5f8b48, 1);
    g.fillEllipse(480, 342, 66, 23);

    // Small blooming marigold dots
    const flowerColors = [0xf59e0b, 0xfbbf24, 0xf97316];
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      g.fillStyle(flowerColors[i % flowerColors.length], 1);
      g.fillCircle(480 + Math.cos(angle) * 20, 341 + Math.sin(angle) * 7, 3.2);
    }

    // Tiny campus stone benches flanking courtyard
    const benchCoords = [
      { x: 375, y: 318 },
      { x: 585, y: 318 },
    ];
    benchCoords.forEach((b) => {
      g.fillStyle(0x1e2c1a, 0.16);
      g.fillEllipse(b.x, b.y + 8, 42, 10);
      g.fillStyle(0x8b5a2b, 1);
      g.fillRoundedRect(b.x - 18, b.y - 2, 36, 8, 3);
      g.fillStyle(0x5c3a21, 1);
      g.fillRect(b.x - 14, b.y + 4, 4, 6);
      g.fillRect(b.x + 10, b.y + 4, 4, 6);
    });
  }

  private drawTreesAndLampPosts(): void {
    const treePositions = [
      { x: 76, y: 210, s: 1.08 },
      { x: 478, y: 185, s: 0.94 },
      { x: 882, y: 215, s: 1.12 },
      { x: 48, y: 446, s: 1.18 },
      { x: 912, y: 452, s: 1.1 },
    ];

    treePositions.forEach((t) => {
      const container = this.add.container(t.x, t.y).setDepth(t.y);
      const tg = this.add.graphics();
      // Drop shadow
      tg.fillStyle(0x1e2c1a, 0.22);
      tg.fillEllipse(10 * t.s, 22 * t.s, 54 * t.s, 18 * t.s);
      // Trunk
      tg.fillStyle(0x6b4423, 1);
      tg.fillRect(-6 * t.s, -8 * t.s, 12 * t.s, 30 * t.s);
      // Canopy (layered warm greens)
      tg.fillStyle(0x4d7c41, 1);
      tg.fillCircle(0, -24 * t.s, 28 * t.s);
      tg.fillStyle(0x659b52, 1);
      tg.fillCircle(-12 * t.s, -28 * t.s, 20 * t.s);
      tg.fillCircle(12 * t.s, -26 * t.s, 19 * t.s);
      tg.fillStyle(0x81b666, 0.85);
      tg.fillCircle(-4 * t.s, -36 * t.s, 15 * t.s);
      container.add(tg);
      this.trees.push(container);
    });

    // Subtle vintage campus lamp posts
    const lamps = [
      { x: 356, y: 256 },
      { x: 604, y: 256 },
    ];
    lamps.forEach((l) => {
      const lg = this.add.graphics().setDepth(l.y);
      lg.fillStyle(0x1e2c1a, 0.2);
      lg.fillEllipse(l.x + 4, l.y + 4, 16, 6);
      lg.fillStyle(0x334155, 1);
      lg.fillRect(l.x - 2, l.y - 46, 4, 50);
      lg.fillStyle(0xfef08a, 0.9);
      lg.fillCircle(l.x, l.y - 48, 5);
    });
  }

  private drawClassmateNpc(): void {
    const nx = 362;
    const ny = 248;
    const npc = this.add.container(nx, ny).setDepth(ny);
    const ng = this.add.graphics();
    ng.fillStyle(0x1e2c1a, 0.22);
    ng.fillEllipse(0, 12, 22, 8);
    // Legs
    ng.fillStyle(0x334155, 1);
    ng.fillRect(-5, 2, 4, 10);
    ng.fillRect(1, 2, 4, 10);
    // Shirt (teal friend)
    ng.fillStyle(0x0d9488, 1);
    ng.fillRoundedRect(-7, -14, 14, 18, 4);
    // Head
    ng.fillStyle(0xf1c27d, 1);
    ng.fillCircle(0, -21, 7.5);
    // Hair
    ng.fillStyle(0x1f2937, 1);
    ng.beginPath();
    ng.arc(0, -22, 7.5, Math.PI, 0, false);
    ng.closePath();
    ng.fillPath();
    npc.add(ng);

    // Hint speech bubble (shown only on roll-call bells!)
    this.classmateBubble = this.add.container(nx + 4, ny - 60).setDepth(600).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(0xfffbeb, 0.98);
    bg.fillRoundedRect(-118, -28, 236, 42, 12);
    bg.lineStyle(2, 0xd97706, 1);
    bg.strokeRoundedRect(-118, -28, 236, 42, 12);
    // Speech tail
    bg.fillStyle(0xfffbeb, 1);
    bg.fillTriangle(-8, 13, 6, 13, -1, 23);
    bg.lineStyle(2, 0xd97706, 1);
    bg.lineBetween(-8, 13, -1, 23);
    bg.lineBetween(6, 13, -1, 23);

    this.classmateBubbleText = this.add
      .text(0, -7, '', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#78350f',
        align: 'center',
        wordWrap: { width: 218 },
      })
      .setOrigin(0.5);

    this.classmateBubble.add([bg, this.classmateBubbleText]);
  }

  private createStudent(): void {
    this.student = this.add.container(WAYPOINTS.hostelDoor.x, WAYPOINTS.hostelDoor.y);
    this.student.setDepth(WAYPOINTS.hostelDoor.y);

    this.studentShadow = this.add.ellipse(0, 18, 30, 11, 0x1e2c1a, 0.28);

    this.studentBody = this.add.container(0, 0);

    // Backpack
    const backpack = this.add.rectangle(-9, -6, 10, 20, 0xd97706, 1).setStrokeStyle(1.5, 0x78350f);
    // Legs
    this.leftLeg = this.add.rectangle(-5, 8, 6, 14, 0x1e293b, 1);
    this.rightLeg = this.add.rectangle(5, 8, 6, 14, 0x1e293b, 1);
    // Torso (campus navy hoodie)
    const torso = this.add.rectangle(0, -6, 18, 22, 0x1d4ed8, 1).setStrokeStyle(1.5, 0x14213d);
    // Arms
    this.leftArm = this.add.rectangle(-10, -5, 5, 16, 0x2563eb, 1);
    this.rightArm = this.add.rectangle(10, -5, 5, 16, 0x2563eb, 1);
    // Head
    const head = this.add.circle(0, -24, 10.5, 0xf3c68c, 1).setStrokeStyle(1.5, 0x14213d);
    // Hair cap
    const hair = this.add.graphics();
    hair.fillStyle(0x14213d, 1);
    hair.fillEllipse(0, -30, 22, 11);
    hair.fillCircle(-8, -26, 4.5);
    // Eyes
    const eyeL = this.add.circle(-3.5, -23.5, 1.4, 0x14213d, 1);
    const eyeR = this.add.circle(3.5, -23.5, 1.4, 0x14213d, 1);

    this.studentBody.add([
      backpack,
      this.leftLeg,
      this.rightLeg,
      this.leftArm,
      this.rightArm,
      torso,
      head,
      hair,
      eyeL,
      eyeR,
    ]);

    this.student.add([this.studentShadow, this.studentBody]);
  }

  private createTutorialPointer(): void {
    this.tutorialArrow = this.add.container(270, 56).setDepth(700).setVisible(false);
    const ag = this.add.graphics();
    ag.fillStyle(0xd97706, 1);
    ag.lineStyle(2, 0x14213d, 1);
    ag.beginPath();
    ag.moveTo(-12, -16);
    ag.lineTo(12, -16);
    ag.lineTo(12, 0);
    ag.lineTo(22, 0);
    ag.lineTo(0, 22);
    ag.lineTo(-22, 0);
    ag.lineTo(-12, 0);
    ag.closePath();
    ag.fillPath();
    ag.strokePath();
    this.tutorialArrow.add(ag);
  }

  private setupInteractiveZones(): void {
    // Classroom clickable zone
    this.classroomZone = this.add
      .zone(270, 174, 260, 160)
      .setInteractive({ useHandCursor: true })
      .setDepth(800);

    this.classroomZone.on('pointerover', () => {
      if (this.state.interactive && !this.isWalking) {
        this.classroomHighlight.setVisible(true);
      }
    });
    this.classroomZone.on('pointerout', () => {
      this.classroomHighlight.setVisible(false);
    });
    this.classroomZone.on('pointerdown', () => {
      if (this.state.interactive && !this.isWalking) {
        playClick();
        this.callbacks.onSelectDestination('classroom');
      }
    });

    // Library clickable zone
    this.libraryZone = this.add
      .zone(688, 174, 248, 160)
      .setInteractive({ useHandCursor: true })
      .setDepth(800);

    this.libraryZone.on('pointerover', () => {
      if (this.state.interactive && !this.isWalking && !this.state.tutorialActive) {
        this.libraryHighlight.setVisible(true);
      }
    });
    this.libraryZone.on('pointerout', () => {
      this.libraryHighlight.setVisible(false);
    });
    this.libraryZone.on('pointerdown', () => {
      if (this.state.interactive && !this.isWalking && !this.state.tutorialActive) {
        playClick();
        this.callbacks.onSelectDestination('library');
      }
    });

    // Canteen flavour-only zone
    const canteenZone = this.add
      .zone(780, 392, 195, 110)
      .setInteractive({ useHandCursor: false })
      .setDepth(800);
    canteenZone.on('pointerdown', () => {
      this.showCanteenFlavour();
    });
  }

  private showCanteenFlavour(): void {
    this.canteenBubble.setVisible(true);
    this.canteenBubbleTimer?.remove();
    this.canteenBubbleTimer = this.time.delayedCall(1800, () => {
      this.canteenBubble.setVisible(false);
    });
  }

  public syncState(next: CampusSceneProps): void {
    const prev = this.state;
    this.state = next;

    // Trigger reset position on returning to title or Monday bell 1
    if (prev.phase !== 'title' && next.phase === 'title') {
      this.resetStudentToHostel();
    }
    if (
      prev.phase === 'result' &&
      (next.phase === 'hook' || next.phase === 'playing')
    ) {
      this.resetStudentToHostel();
    }

    // Trigger walk animation when entering walking phase
    if (
      next.phase === 'walking' &&
      prev.phase !== 'walking' &&
      !this.isWalking
    ) {
      // handled via explicit startWalk call from wrapper
    }

    this.applyStateVisuals(next);

    // Floating feedback + light camera shake on bad news
    if (next.lastFeedback && next.lastFeedback.id !== this.lastFeedbackId) {
      this.lastFeedbackId = next.lastFeedback.id;
      this.spawnFloatingText(
        next.lastFeedback.text,
        next.lastFeedback.tone,
        next.lastFeedback.subtext
      );
      if (next.lastFeedback.tone === 'negative') {
        this.cameras.main.shake(220, 0.008);
      } else if (next.lastFeedback.tone === 'positive') {
        this.spawnBurstParticles(this.student.x, this.student.y - 24);
      }
    }
  }

  private spawnBurstParticles(cx: number, cy: number): void {
    const colors = [0x15803d, 0xfbbf24, 0xd97706, 0x22c55e, 0xfef3c7];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const dist = 34 + Math.random() * 34;
      const p = this.add
        .circle(cx, cy, 3.5 + Math.random() * 2, colors[i % colors.length], 1)
        .setDepth(945);
      this.tweens.add({
        targets: p,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist - 14,
        alpha: 0,
        scale: 0.2,
        duration: 540 + Math.random() * 220,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  public resetStudentToHostel(): void {
    this.tweens.killTweensOf(this.student);
    this.isWalking = false;
    this.lastLocation = 'hostel';
    this.student.setPosition(WAYPOINTS.hostelDoor.x, WAYPOINTS.hostelDoor.y);
    this.student.setDepth(WAYPOINTS.hostelDoor.y);
    this.studentBody.setPosition(0, 0);
  }

  public startWalk(destination: BellDestination): void {
    if (this.isWalking) return;
    this.isWalking = true;
    this.classroomHighlight.setVisible(false);
    this.libraryHighlight.setVisible(false);
    this.tutorialArrow.setVisible(false);

    const target =
      destination === 'classroom' ? WAYPOINTS.classroomDoor : WAYPOINTS.libraryDoor;

    // Walk smoothly in <= 1.05s through courtyard hub for natural angled campus path
    const goViaHub =
      this.lastLocation !== destination &&
      Phaser.Math.Distance.Between(this.student.x, this.student.y, target.x, target.y) > 140;

    if (goViaHub) {
      this.tweens.add({
        targets: this.student,
        x: WAYPOINTS.hub.x,
        y: WAYPOINTS.hub.y,
        duration: 460,
        ease: 'Quad.easeInOut',
        onUpdate: () => {
          this.student.setDepth(this.student.y);
        },
        onComplete: () => {
          this.tweens.add({
            targets: this.student,
            x: target.x,
            y: target.y,
            duration: 540,
            ease: 'Quad.easeInOut',
            onUpdate: () => {
              this.student.setDepth(this.student.y);
            },
            onComplete: () => {
              this.finishWalk(destination);
            },
          });
        },
      });
    } else {
      this.tweens.add({
        targets: this.student,
        x: target.x,
        y: target.y,
        duration: 620,
        ease: 'Quad.easeInOut',
        onUpdate: () => {
          this.student.setDepth(this.student.y);
        },
        onComplete: () => {
          this.finishWalk(destination);
        },
      });
    }
  }

  private finishWalk(destination: BellDestination): void {
    this.isWalking = false;
    this.lastLocation = destination;
    this.leftLeg.setRotation(0);
    this.rightLeg.setRotation(0);
    this.leftArm.setRotation(0);
    this.rightArm.setRotation(0);
    this.studentBody.y = 0;
    this.callbacks.onWalkComplete(destination);
  }

  private applyStateVisuals(state: CampusSceneProps): void {
    // Time-of-day atmospheric tint
    if (state.phase === 'title') {
      this.skyTint.setFillStyle(0xffc98b, 0.16);
      this.sunOrb.setPosition(790, 74).setFillStyle(0xffb703, 0.62);
    } else if (state.phase === 'night_choice') {
      this.skyTint.setFillStyle(0x0f172a, 0.42);
      this.sunOrb.setPosition(140, 56).setFillStyle(0xfef3c7, 0.72);
    } else if (state.bell === 0) {
      this.skyTint.setFillStyle(0xffe1ad, 0.1);
      this.sunOrb.setPosition(760, 62).setFillStyle(0xffd166, 0.55);
    } else if (state.bell === 1) {
      this.skyTint.setFillStyle(0xffffff, 0.0);
      this.sunOrb.setPosition(510, 44).setFillStyle(0xfff3b0, 0.55);
    } else {
      this.skyTint.setFillStyle(0xf59e0b, 0.11);
      this.sunOrb.setPosition(210, 76).setFillStyle(0xfb923c, 0.52);
    }

    // Subject badge above Classroom (reveals CANCELLED only if player read the phone notice!)
    const showFreeSlot = state.isCancelled && state.knowsCancellation;
    const badgeColor = showFreeSlot
      ? 0xf0fdf4
      : state.isRollCall
        ? 0xfef3c7
        : 0xfaf8f4;
    const strokeColor = showFreeSlot
      ? 0x15803d
      : state.isRollCall
        ? 0xd97706
        : 0x14213d;
    const label = showFreeSlot ? `${state.subject} · FREE` : `${state.subject}`;

    this.classroomBadgeBg.clear();
    const bw = showFreeSlot ? 142 : 116;
    this.classroomBadgeBg.fillStyle(badgeColor, 0.96);
    this.classroomBadgeBg.fillRoundedRect(270 - bw / 2, 58, bw, 26, 13);
    this.classroomBadgeBg.lineStyle(2, strokeColor, 1);
    this.classroomBadgeBg.strokeRoundedRect(270 - bw / 2, 58, bw, 26, 13);
    this.classroomBadgeText.setText(label);
    this.classroomBadgeText.setColor(showFreeSlot ? '#15803d' : '#14213d');
    this.classroomBadgeText.setPosition(270, 71);

    // Tutorial arrow only on Mon Bell 1 tutorial
    this.tutorialArrow.setVisible(state.tutorialActive && state.phase === 'playing');

    // Classmate hint bubble on surprise roll call bells during play/lecture
    const showHint =
      state.isRollCall &&
      Boolean(state.rollCallHint) &&
      (state.phase === 'playing' || state.phase === 'walking' || state.phase === 'lecture');
    this.classmateBubble.setVisible(showHint);
    if (showHint && state.rollCallHint) {
      this.classmateBubbleText.setText(state.rollCallHint);
    }

    // Warm hostel windows at night
    this.windowGlows.forEach((win) => {
      win.setAlpha(state.phase === 'night_choice' ? 1 : 0.85);
    });
  }

  private spawnFloatingText(
    text: string,
    tone: 'positive' | 'negative' | 'neutral',
    subtext?: string
  ): void {
    const color =
      tone === 'positive'
        ? '#15803d'
        : tone === 'negative'
        ? '#b91c1c'
        : '#92400e';
    const bg =
      tone === 'positive'
        ? 0xf0fdf4
        : tone === 'negative'
        ? 0xfef2f2
        : 0xfffbeb;
    const border =
      tone === 'positive'
        ? 0x15803d
        : tone === 'negative'
        ? 0xc81e1e
        : 0xd97706;

    const fx = this.student.x;
    const fy = this.student.y - 54;
    const group = this.add.container(fx, fy).setDepth(950);

    const g = this.add.graphics();
    const boxW = Math.max(138, text.length * 10 + 36);
    const boxH = subtext ? 46 : 32;
    g.fillStyle(bg, 0.98);
    g.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 10);
    g.lineStyle(2, border, 1);
    g.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 10);

    const mainT = this.add
      .text(0, subtext ? -7 : 0, text, {
        fontFamily: '"Fredoka", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5);

    group.add([g, mainT]);

    if (subtext) {
      const subT = this.add
        .text(0, 10, subtext, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '10.5px',
          fontStyle: 'bold',
          color: '#334155',
        })
        .setOrigin(0.5);
      group.add(subT);
    }

    this.tweens.add({
      targets: group,
      y: fy - 56,
      alpha: 0,
      duration: 1400,
      ease: 'Cubic.easeOut',
      onComplete: () => group.destroy(),
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.idleTime += dt;

    // Clouds drift slowly across the dawn/campus sky
    this.cloudLayer.forEach((cloud, idx) => {
      cloud.x += (6 + idx * 3.5) * dt;
      if (cloud.x > LOGICAL_WIDTH + 60) {
        cloud.x = -60;
      }
    });

    // Subtle tree sway
    this.trees.forEach((tree, idx) => {
      tree.rotation = Math.sin(this.idleTime * 1.1 + idx * 1.7) * 0.018;
    });

    // Chai steam rising gently from canteen
    this.steamPuffs.forEach((puff, idx) => {
      puff.y -= 14 * dt;
      puff.x += Math.sin(this.idleTime * 2 + idx) * 4 * dt;
      puff.alpha = Math.max(0, puff.alpha - 0.16 * dt);
      if (puff.alpha <= 0.02) {
        puff.y = 374;
        puff.x = 764 + idx * 24;
        puff.alpha = 0.5;
      }
    });

    // Tutorial arrow bounce
    if (this.tutorialArrow.visible) {
      this.tutorialArrow.y = 28 + Math.sin(this.idleTime * 5) * 7;
    }

    // Gentle campus bell sway
    if (this.roofBell) {
      const bellSpeed = this.state.phase === 'playing' ? 4.5 : 1.5;
      const bellAmp = this.state.phase === 'playing' ? 0.14 : 0.04;
      this.roofBell.rotation = Math.sin(this.idleTime * bellSpeed) * bellAmp;
    }

    // Night stars twinkle when dark
    const isNight = this.state.phase === 'night_choice';
    this.nightStars.forEach((star, idx) => {
      star.alpha = isNight
        ? 0.45 + 0.5 * Math.sin(this.idleTime * 2.8 + idx * 1.3)
        : 0;
    });

    // Floating sunlit leaves across campus
    this.leaves.forEach((leaf) => {
      leaf.obj.x += (leaf.speedX + Math.sin(this.idleTime * 2 + leaf.phase) * 10) * dt;
      leaf.obj.y += leaf.speedY * dt;
      leaf.obj.rotation += 1.4 * dt;
      if (leaf.obj.x > LOGICAL_WIDTH + 20) leaf.obj.x = -20;
      if (leaf.obj.y > LOGICAL_HEIGHT - 10) {
        leaf.obj.y = 128;
        leaf.obj.x = Math.random() * LOGICAL_WIDTH * 0.85;
      }
    });

    // Student idle & walk animations
    if (this.isWalking) {
      this.walkAnimTime += dt * 15;
      const swing = Math.sin(this.walkAnimTime);
      this.leftLeg.setRotation(swing * 0.55);
      this.rightLeg.setRotation(-swing * 0.55);
      this.leftArm.setRotation(-swing * 0.5);
      this.rightArm.setRotation(swing * 0.5);
      this.studentBody.y = -Math.abs(Math.cos(this.walkAnimTime)) * 5;

      this.stepCooldown -= dt;
      if (this.stepCooldown <= 0) {
        playStep();
        this.stepCooldown = 0.22;
      }
    } else {
      // Gentle breathing idle bounce
      this.studentBody.y = Math.sin(this.idleTime * 3.1) * 1.8;
      this.leftLeg.setRotation(0);
      this.rightLeg.setRotation(0);
      this.leftArm.setRotation(Math.sin(this.idleTime * 2.1) * 0.05);
      this.rightArm.setRotation(-Math.sin(this.idleTime * 2.1) * 0.05);
    }
  }
}
