import * as THREE from 'three'
import { TennisMode } from '../mode.js'
import { buildCourt } from '../court.js'
import { buildBall, buildBlob, buildTrail } from '../ball.js'

const TRACKS = [
  {
    id: 'forehand',
    color: 0xff8a4c,
    from: [-4.2, 0.9, -9.6],
    to: [3.4, 0.9, -8.8],
    height: 2.7,
    speed: 0.34,
    phase: 0.02,
    spin: 2.4
  },
  {
    id: 'backhand',
    color: 0x5ec8ff,
    from: [-4.5, 1.0, -10.2],
    to: [3.8, 0.65, -7.2],
    height: 1.75,
    speed: 0.39,
    phase: 0.21,
    spin: -2.1
  },
  {
    id: 'serve',
    color: 0xf2fbf2,
    from: [0.4, 2.55, -11.3],
    to: [2.8, 0.45, 3.2],
    height: 2.2,
    speed: 0.27,
    phase: 0.44,
    spin: 1.2
  },
  {
    id: 'slice',
    color: 0xa78bfa,
    from: [-1.8, 2.3, -11.2],
    to: [4.2, 0.35, 3.8],
    height: 1.35,
    speed: 0.31,
    phase: 0.63,
    spin: -3.2
  },
  {
    id: 'topspin',
    color: 0xbef264,
    from: [-0.6, 2.6, -11.4],
    to: [-2.6, 0.35, 5.2],
    height: 3.15,
    speed: 0.24,
    phase: 0.8,
    spin: 3.6
  },
  {
    id: 'spin',
    color: 0xc084fc,
    from: [-5.2, 1.2, -1.4],
    to: [5.2, 1.2, -1.4],
    height: 2.4,
    speed: 0.45,
    phase: 0.13,
    spin: 4.2
  }
]

const BEACONS = [
  { x: -8.6, z: -9.3, color: 0xff8a4c },
  { x: -9.4, z: -3.8, color: 0x5ec8ff },
  { x: -7.8, z: 4.4, color: 0x38bdf8 },
  { x: -4.8, z: 8.2, color: 0xffd166 },
  { x: 0.5, z: 9.1, color: 0xd9ff00 },
  { x: 5.4, z: 8.0, color: 0x7cf2b0 },
  { x: 8.5, z: 3.6, color: 0xfbbf58 },
  { x: 9.1, z: -3.6, color: 0xff6b9a },
  { x: 7.3, z: -9.2, color: 0xbef264 }
]

function lerp(a, b, t) {
  return a + (b - a) * t
}

function samplePath(points, t) {
  const clamped = Math.max(0, Math.min(0.999999, t))
  const raw = clamped * (points.length - 1)
  const index = Math.floor(raw)
  const a = points[index]
  const b = points[Math.min(points.length - 1, index + 1)]
  const k = raw - index
  return new THREE.Vector3(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k))
}

function makePathPoints(track) {
  const points = []
  const [x0, y0, z0] = track.from
  const [x1, y1, z1] = track.to
  for (let i = 0; i <= 96; i += 1) {
    const t = i / 96
    const arc = Math.sin(Math.PI * t)
    points.push({
      x: lerp(x0, x1, t),
      y: lerp(y0, y1, t) + track.height * arc,
      z: lerp(z0, z1, t) + Math.sin(t * Math.PI * 2) * 0.32
    })
  }
  return points
}

/** 网球世界的总览主场：一个持续运行的球场动画，DOM 热点叠在上面做模块入口。 */
export class HubMode extends TennisMode {
  constructor(stage) {
    super(stage)
    this.id = 'hub'
    this.time = 0
    this.lanes = []
    this.beacons = []
    this.build()
  }

  build() {
    const court = buildCourt({ surface: 'hard', outer: false })
    court.group.position.y = -0.06
    this.add(court.group)

    const coreGroup = new THREE.Group()
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xd9ff00,
      wireframe: true,
      transparent: true,
      opacity: 0.42
    })
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), coreMat)
    core.position.set(0, 3.45, 0)
    coreGroup.add(core)

    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide
    })
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.018, 8, 96), orbitMat)
    orbit.position.copy(core.position)
    orbit.rotation.x = Math.PI * 0.36
    coreGroup.add(orbit)
    this.core = core
    this.orbit = orbit
    this.add(coreGroup)

    BEACONS.forEach((item, index) => {
      const geo = new THREE.TorusGeometry(0.42, 0.035, 8, 40)
      const mat = new THREE.MeshBasicMaterial({
        color: item.color,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.set(item.x, 0.02, item.z)
      this.add(mesh)
      this.beacons.push({ mesh, mat, phase: index * 0.61 })
    })

    TRACKS.forEach((track) => {
      const ball = buildBall({ color: track.color })
      const trail = buildTrail({ max: 96, color: track.color, opacity: 0.52 })
      const blob = buildBlob()
      const points = makePathPoints(track)
      ball.group.scale.setScalar(1.06)
      this.add(ball.group)
      this.add(trail.line)
      this.add(blob.mesh)
      this.lanes.push({ ...track, ball, trail, blob, points })
    })
  }

  cameraPresets() {
    return {
      hub: {
        pos: new THREE.Vector3(15.2, 10.8, 16.8),
        target: new THREE.Vector3(0, 1.25, -0.8)
      }
    }
  }

  defaultCamera() {
    return 'hub'
  }

  update(dt) {
    this.time += dt

    this.core.rotation.y += dt * 0.55
    this.core.rotation.x += dt * 0.24
    this.core.scale.setScalar(1 + Math.sin(this.time * 1.7) * 0.06)
    this.orbit.rotation.z += dt * 0.72
    this.orbit.rotation.y += dt * 0.36

    this.beacons.forEach((item) => {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 1.8 + item.phase)
      item.mesh.scale.setScalar(0.88 + pulse * 0.32)
      item.mat.opacity = 0.18 + pulse * 0.24
    })

    this.lanes.forEach((lane) => {
      const t = (this.time * lane.speed + lane.phase) % 1
      const pos = samplePath(lane.points, t)
      lane.ball.group.position.copy(pos)
      lane.ball.group.rotation.x += dt * lane.spin
      lane.ball.group.rotation.y += dt * lane.spin * 0.62
      lane.blob.update(pos.x, pos.y, pos.z)
      const index = Math.floor(t * (lane.points.length - 1))
      const start = Math.max(0, index - 54)
      lane.trail.fill(lane.points, index, start)
    })
  }
}
