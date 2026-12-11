import * as THREE from 'three'
import { TennisMode } from '../mode.js'
import { HUB_ENTRIES } from '../catalog.js'

const COLS = 4
const COURT_W = 8.4
const COURT_D = 5.8
const GAP_X = 2.6
const GAP_Z = 2.4
const LABEL_W = 4.9
const LABEL_H = 1.42

function hexOf(value) {
  return Number.parseInt(String(value || '#ffffff').replace('#', ''), 16)
}

function courtPosition(entry) {
  const x = (entry.col - (COLS - 1) / 2) * (COURT_W + GAP_X)
  const z = (entry.row - 1.5) * (COURT_D + GAP_Z)
  return new THREE.Vector3(x, 0, z)
}

function makeLabel(entry, accentCss) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 112
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = 'rgba(4, 18, 22, 0.94)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = accentCss
  ctx.fillRect(0, 0, 14, canvas.height)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4)

  ctx.textBaseline = 'middle'
  ctx.font = '27px "Microsoft YaHei", sans-serif'
  ctx.fillText(entry.icon || '🎾', 30, 40)
  ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#f4fff6'
  ctx.fillText(entry.short, 70, 43)
  ctx.font = '20px ui-monospace, Menlo, monospace'
  ctx.fillStyle = accentCss
  ctx.fillText(entry.en, 70, 82)

  ctx.font = 'bold 28px ui-monospace, Menlo, monospace'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.textAlign = 'right'
  ctx.fillText(String(entry.court).padStart(2, '0'), canvas.width - 22, 38)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false
  }))
  sprite.scale.set(LABEL_W, LABEL_H, 1)
  return sprite
}

function makeFigure(accent, seated = false) {
  const group = new THREE.Group()
  const shirtMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.65 })
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c9a5, roughness: 0.8 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
  const racketMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5, metalness: 0.12 })

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.78, 0.32), shirtMat)
  torso.position.y = seated ? 1.15 : 1.35
  torso.castShadow = true
  group.add(torso)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), skinMat)
  head.position.y = seated ? 1.72 : 1.95
  head.castShadow = true
  group.add(head)

  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, 0.34), darkMat)
  hips.position.y = seated ? 0.72 : 0.86
  group.add(hips)

  function arm(side) {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.36, (seated ? 1.42 : 1.62), 0)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.16), skinMat)
    mesh.position.y = -0.33
    mesh.castShadow = true
    pivot.add(mesh)
    group.add(pivot)
    return pivot
  }

  function leg(side) {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.15, 0.76, 0)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.74, 0.2), darkMat)
    mesh.position.y = -0.37
    mesh.castShadow = true
    pivot.add(mesh)
    group.add(pivot)
    return pivot
  }

  const armL = arm(-1)
  const armR = arm(1)
  const legL = leg(-1)
  const legR = leg(1)

  if (seated) {
    legL.rotation.x = -Math.PI / 2.4
    legR.rotation.x = -Math.PI / 2.4
  }

  const racket = new THREE.Group()
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 24), racketMat)
  hoop.position.y = -0.78
  racket.add(hoop)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.46, 8), darkMat)
  handle.position.y = -0.42
  racket.add(handle)
  armR.add(racket)

  return { group, torso, head, armL, armR, legL, legR, racket, hoop, materials: [shirtMat, skinMat, darkMat, racketMat] }
}

function makeBall(color, radius = 0.16) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.16 })
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), mat)
  sphere.castShadow = true
  group.add(sphere)
  const seamMat = new THREE.MeshBasicMaterial({ color: 0xf7ffe6 })
  const seam = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.05, 6, 18), seamMat)
  seam.rotation.y = Math.PI / 2.6
  group.add(seam)
  return { group, mat, seamMat }
}

function makeRacketProp(color) {
  const group = new THREE.Group()
  const frameMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.18 })
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x17202a, roughness: 0.9 })
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 10, 32), frameMat)
  hoop.position.y = 1.35
  group.add(hoop)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.35, 10), gripMat)
  handle.position.y = 0.55
  group.add(handle)
  const stringMat = new THREE.LineBasicMaterial({ color: 0xeafff2, transparent: true, opacity: 0.42 })
  const pts = []
  for (let i = -2; i <= 2; i += 1) {
    pts.push(new THREE.Vector3(i * 0.2, 0.76, 0), new THREE.Vector3(i * 0.2, 1.94, 0))
    pts.push(new THREE.Vector3(-0.52, 1.35 + i * 0.2, 0), new THREE.Vector3(0.52, 1.35 + i * 0.2, 0))
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), stringMat))
  return group
}

function makeTvScene(accent) {
  const group = new THREE.Group()

  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.8), cabinetMat)
  cabinet.position.set(-1.25, 0.25, -0.7)
  group.add(cabinet)

  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.18), cabinetMat)
  tvFrame.position.set(-1.25, 1.35, -0.7)
  group.add(tvFrame)

  const screenMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9 })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.08), screenMat)
  screen.position.set(-1.25, 1.35, -0.59)
  group.add(screen)

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.55, 10), cabinetMat)
  stand.position.set(-1.25, 0.62, -0.7)
  group.add(stand)

  const viewer = makeFigure(accent, true)
  viewer.group.position.set(1.35, 0, 0.85)
  viewer.group.rotation.y = -0.62
  group.add(viewer.group)

  return { group, screenMat, viewer }
}

function makeScoreBoard() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(8, 28, 30, 0.95)'
  ctx.fillRect(0, 0, 256, 96)
  ctx.strokeStyle = '#d8f34a'
  ctx.lineWidth = 4
  ctx.strokeRect(3, 3, 250, 90)
  ctx.font = 'bold 34px ui-monospace, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f4fff6'
  ctx.fillText('15 : 30', 128, 48)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
  sprite.scale.set(1.8, 0.68, 1)
  return sprite
}

function makeParabola(color) {
  const points = []
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40
    points.push(new THREE.Vector3(-3.2 + t * 6.4, 0.32 + Math.sin(Math.PI * t) * 2.2, 1.4 - t * 2.8))
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.62 })
  )
  return { line, points }
}

/** 多场地网球中心：16 块迷你场地，每块场地播放一个模块动作并可点击进入。 */
export class HubMode extends TennisMode {
  constructor(stage) {
    super(stage)
    this.id = 'hub'
    this.time = 0
    this.courts = new Map()
    this.hitboxes = []
    this.hovered = ''
    this.onPick = null
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.build()
    this.bindPointer()
  }

  build() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(72, 56),
      new THREE.MeshStandardMaterial({ color: 0x0b1e22, roughness: 0.95 })
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.12
    ground.receiveShadow = true
    this.add(ground)

    const grid = new THREE.GridHelper(72, 36, 0x1c4a46, 0x153733)
    grid.position.y = -0.1
    grid.material.transparent = true
    grid.material.opacity = 0.28
    this.add(grid)

    HUB_ENTRIES.forEach((entry) => this.buildCourt(entry))
  }

  buildCourt(entry) {
    const accent = hexOf(entry.color)
    const group = new THREE.Group()
    group.position.copy(courtPosition(entry))
    this.add(group)

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x173b36,
      roughness: 0.86,
      emissive: accent,
      emissiveIntensity: 0.06
    })
    const base = new THREE.Mesh(new THREE.BoxGeometry(COURT_W, 0.12, COURT_D), baseMat)
    base.receiveShadow = true
    group.add(base)

    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(COURT_W, 0.14, COURT_D)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 })
    )
    group.add(border)

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf4fff6, transparent: true, opacity: 0.82 })
    const addLine = (w, d, x, z, y = 0.07) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), lineMat)
      mesh.position.set(x, y, z)
      group.add(mesh)
      return mesh
    }
    addLine(COURT_W - 0.5, 0.045, 0, COURT_D / 2 - 0.45)
    addLine(COURT_W - 0.5, 0.045, 0, -COURT_D / 2 + 0.45)
    addLine(0.045, COURT_D - 0.9, -COURT_W / 2 + 0.45, 0)
    addLine(0.045, COURT_D - 0.9, COURT_W / 2 - 0.45, 0)
    addLine(COURT_W - 1.8, 0.04, 0, COURT_D / 4)
    addLine(COURT_W - 1.8, 0.04, 0, -COURT_D / 4)
    addLine(0.04, COURT_D / 2, 0, COURT_D / 4)
    addLine(0.04, COURT_D / 2, 0, -COURT_D / 4)

    const net = new THREE.Mesh(
      new THREE.BoxGeometry(COURT_W - 0.3, 0.05, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xf8fff8, transparent: true, opacity: 0.76 })
    )
    net.position.y = 0.52
    group.add(net)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    ;[-1, 1].forEach((side) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.6, 8), postMat)
      post.position.set(side * (COURT_W / 2 - 0.18), 0.3, 0)
      group.add(post)
    })

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(COURT_W, 3.2, COURT_D),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    )
    hit.position.y = 1.6
    hit.userData.modeId = entry.mode
    group.add(hit)
    this.hitboxes.push(hit)

    const label = makeLabel(entry, entry.color)
    label.position.set(0, 3.55, -COURT_D / 2 + 0.1)
    group.add(label)

    const rec = {
      entry,
      group,
      baseMat,
      border,
      label,
      phase: (entry.court * 0.137) % 1,
      figure: null,
      ball: null,
      balls: [],
      rackets: [],
      screenMat: null,
      parabola: null
    }

    this.buildSceneActor(rec, accent)
    this.courts.set(entry.mode, rec)
  }

  buildSceneActor(rec, accent) {
    const { entry, group } = rec

    if (entry.scene === 'tv') {
      const tv = makeTvScene(accent)
      group.add(tv.group)
      rec.screenMat = tv.screenMat
      rec.viewer = tv.viewer
      return
    }

    if (entry.scene === 'balllab') {
      const ball = makeBall(accent, 0.55)
      ball.group.position.y = 1.05
      group.add(ball.group)
      rec.ball = ball
      const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.018, 8, 40), ringMat)
      ring.position.y = 1.05
      ring.rotation.x = Math.PI / 2
      group.add(ring)
      rec.rings = [ring]
      return
    }

    if (entry.scene === 'spin') {
      rec.balls = [0xff5d5d, 0xd9ff00, 0x7dd3fc].map((color, index) => {
        const ball = makeBall(color, 0.2)
        ball.group.position.set(-2.2 + index * 2.2, 1.1, 0.8 - index * 0.8)
        group.add(ball.group)
        return ball
      })
      return
    }

    if (entry.scene === 'model') {
      const parabola = makeParabola(accent)
      group.add(parabola.line)
      const ball = makeBall(accent, 0.19)
      group.add(ball.group)
      rec.parabola = parabola
      rec.ball = ball
      return
    }

    if (entry.scene === 'court') {
      const board = makeScoreBoard()
      board.position.set(0, 2.1, -1.9)
      group.add(board)
      rec.board = board
      return
    }

    if (entry.scene === 'gear' || entry.scene === 'grip' || entry.scene === 'history') {
      const count = entry.scene === 'history' ? 3 : 1
      rec.rackets = Array.from({ length: count }, (_, index) => {
        const racket = makeRacketProp(accent)
        racket.scale.setScalar(entry.scene === 'history' ? 0.6 + index * 0.28 : 1.25)
        racket.position.set((index - (count - 1) / 2) * 1.6, 0.1, entry.scene === 'grip' ? 0.4 : 0)
        group.add(racket)
        return racket
      })
      if (entry.scene === 'grip') {
        const fist = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 14, 10),
          new THREE.MeshStandardMaterial({ color: 0xf1c9a5, roughness: 0.8 })
        )
        fist.position.set(0, 0.72, 0.4)
        group.add(fist)
        rec.fist = fist
      }
      return
    }

    const figure = makeFigure(accent)
    figure.group.position.set(0, 0, -1.05)
    figure.group.rotation.y = 0.22
    group.add(figure.group)
    rec.figure = figure

    const ball = makeBall(accent, 0.15)
    ball.group.position.set(-2.6, 0.9, 0.6)
    group.add(ball.group)
    rec.ball = ball
  }

  cameraPresets() {
    return {
      hub: {
        pos: new THREE.Vector3(0, 38, 40),
        target: new THREE.Vector3(0, 0.4, 0)
      }
    }
  }

  defaultCamera() {
    return 'hub'
  }

  animateCourt(rec, t) {
    const u = (t + rec.phase) % 1
    const sway = Math.sin(u * Math.PI * 2)
    const { entry, figure, ball } = rec

    if (figure) {
      figure.torso.rotation.set(0, 0, 0)
      figure.armL.rotation.set(0, 0, 0)
      figure.armR.rotation.set(0, 0, 0)
      figure.legL.rotation.set(0, 0, 0)
      figure.legR.rotation.set(0, 0, 0)

      switch (entry.scene) {
        case 'forehand':
          figure.torso.rotation.y = -0.7 + sway * 0.7
          figure.armR.rotation.y = -1.3 + sway * 1.5
          figure.armR.rotation.z = 0.2 + sway * 0.24
          break
        case 'backhand':
          figure.torso.rotation.y = 0.7 - sway * 0.7
          figure.armL.rotation.y = 1.1 - sway * 1.2
          figure.armR.rotation.y = 0.7 - sway * 1.0
          break
        case 'serve':
        case 'topspin':
          figure.armR.rotation.x = -2.5 + Math.max(0, sway) * 2.6
          figure.armR.rotation.z = 0.1 + sway * 0.2
          figure.torso.rotation.x = -0.12 + sway * 0.14
          break
        case 'slice':
          figure.torso.rotation.y = -0.5 + sway * 0.5
          figure.armR.rotation.y = -1.8 + sway * 1.1
          figure.armR.rotation.x = -0.5
          break
        case 'footwork':
          figure.group.position.x = sway * 2.1
          figure.legL.rotation.x = sway * 0.6
          figure.legR.rotation.x = -sway * 0.6
          figure.torso.rotation.z = sway * 0.1
          break
        case 'stance':
          figure.torso.rotation.y = sway * 0.9
          figure.legL.rotation.y = -0.35 - sway * 0.2
          figure.legR.rotation.y = 0.35 + sway * 0.2
          break
        case 'lab':
          figure.torso.rotation.y = sway * 0.8
          figure.armR.rotation.y = sway > 0 ? -1.2 + sway * 1.2 : 1.2 + sway * 1.2
          break
        default:
          figure.torso.rotation.y = sway * 0.35
      }
    }

    if (ball) {
      if (entry.scene === 'serve' || entry.scene === 'topspin') {
        const toss = u < 0.42 ? Math.sin((u / 0.42) * Math.PI) : 0
        ball.group.position.set(0.4 + sway * 0.5, 0.7 + toss * 2.5, 0.4 + u * 1.2)
      } else if (entry.scene === 'footwork' || entry.scene === 'stance') {
        ball.group.position.set(sway * 2.4, 0.85, 1.1)
      } else {
        const reverse = entry.scene === 'backhand' || entry.scene === 'slice'
        const x = reverse ? 2.8 - u * 5.6 : -2.8 + u * 5.6
        ball.group.position.set(x, 0.45 + Math.sin(Math.PI * u) * 1.25, 0.7)
      }
      ball.group.rotation.x += 0.16
      ball.group.rotation.y += 0.1
    }

    if (rec.balls?.length) {
      rec.balls.forEach((item, index) => {
        const phase = (u + index / 3) % 1
        const arc = Math.sin(Math.PI * phase) * (1.1 + index * 0.35)
        item.group.position.set(-2.4 + phase * 4.8, 0.5 + arc, 1 - index * 0.9)
        item.group.rotation.z += 0.12 + index * 0.05
      })
    }

    if (rec.parabola) {
      const index = Math.floor(u * (rec.parabola.points.length - 1))
      const point = rec.parabola.points[index]
      rec.ball.group.position.copy(point)
    }

    if (rec.rings) {
      rec.rings.forEach((ring, index) => {
        ring.rotation.z += 0.02 + index * 0.01
        ring.scale.setScalar(1 + Math.sin(u * Math.PI * 2 + index) * 0.08)
      })
    }

    if (rec.rackets?.length) {
      rec.rackets.forEach((racket, index) => {
        racket.rotation.y = sway * 0.5 + index * 0.32
        racket.rotation.z = Math.sin(u * Math.PI * 2 + index) * 0.12
      })
    }

    if (rec.fist) {
      rec.fist.rotation.y = sway * 0.6
    }

    if (rec.screenMat) {
      const light = 0.52 + 0.34 * Math.abs(Math.sin(u * Math.PI * 5))
      rec.screenMat.opacity = light
      if (rec.viewer) {
        rec.viewer.head.rotation.y = Math.sin(u * Math.PI * 2) * 0.12
      }
    }

    if (rec.board) {
      rec.board.position.y = 2.1 + Math.sin(u * Math.PI * 2) * 0.08
    }
  }

  update(dt) {
    this.time += dt
    this.courts.forEach((rec) => this.animateCourt(rec, this.time * 0.3))
  }

  pick(event) {
    const rect = this.stage.canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return ''
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.stage.camera)
    const hit = this.raycaster.intersectObjects(this.hitboxes, false)[0]
    return hit?.object.userData.modeId || ''
  }

  setHover(modeId) {
    if (modeId === this.hovered) return
    if (this.hovered) {
      const previous = this.courts.get(this.hovered)
      if (previous) {
        previous.baseMat.emissiveIntensity = 0.06
        previous.label.scale.set(LABEL_W, LABEL_H, 1)
      }
    }
    this.hovered = modeId
    if (modeId) {
      const current = this.courts.get(modeId)
      if (current) {
        current.baseMat.emissiveIntensity = 0.42
        current.label.scale.set(LABEL_W * 1.08, LABEL_H * 1.08, 1)
      }
    }
  }

  bindPointer() {
    const canvas = this.stage.canvas
    this._down = null

    this._onPointerDown = (event) => {
      this._down = { x: event.clientX, y: event.clientY, t: performance.now() }
    }

    this._onPointerUp = (event) => {
      if (!this._down) return
      const dx = event.clientX - this._down.x
      const dy = event.clientY - this._down.y
      const elapsed = performance.now() - this._down.t
      this._down = null
      if (dx * dx + dy * dy > 36 || elapsed > 500) return
      const modeId = this.pick(event)
      if (modeId) this.onPick?.(modeId)
    }

    this._onPointerMove = (event) => {
      const modeId = this.pick(event)
      canvas.style.cursor = modeId ? 'pointer' : 'grab'
      this.setHover(modeId)
    }

    canvas.addEventListener('pointerdown', this._onPointerDown)
    canvas.addEventListener('pointerup', this._onPointerUp)
    canvas.addEventListener('pointermove', this._onPointerMove)
  }

  unbindPointer() {
    const canvas = this.stage.canvas
    canvas.removeEventListener('pointerdown', this._onPointerDown)
    canvas.removeEventListener('pointerup', this._onPointerUp)
    canvas.removeEventListener('pointermove', this._onPointerMove)
    canvas.style.cursor = ''
  }

  dispose() {
    this.unbindPointer()
    super.dispose()
  }
}
