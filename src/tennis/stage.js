import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * 一个渲染器 + 一台相机 + 一套轨道控制，各板块只往 scene 里挂自己的 group。
 * 这样切换板块不会重建 WebGL 上下文。
 */
export class TennisStage {
  constructor(canvas) {
    this.canvas = canvas
    this.disposed = false
    this.mode = null
    this.onFrame = null

    this.scene = new THREE.Scene()
    this._bgOrig = new THREE.Color(0x87ceeb)
    this._fogOrigColor = new THREE.Color(0x87ceeb)
    this._fogOrigDensity = 0.0072
    this.scene.background = this._bgOrig.clone()
    this.scene.fog = new THREE.FogExp2(this._fogOrigColor.clone(), this._fogOrigDensity)

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 220)
    this.camera.position.set(12.6, 7.8, 9.6)

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    // 网球解剖的剖面靠裁剪平面实现，必须开这个开关
    this.renderer.localClippingEnabled = true

    this.buildLights()
    this.buildEnvironment()

    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.maxPolarAngle = Math.PI * 0.485
    this.controls.minDistance = 2.2
    this.controls.maxDistance = 62
    this.controls.target.set(0.4, 1.1, -3)

    this.camGoal = new THREE.Vector3()
    this.targetGoal = new THREE.Vector3()
    this.camBlend = 0

    // 自动环绕相机参数（HubMode 专用）
    this.orbit = null // { center: Vector3, radiusX, radiusZ, height, speed, angle }

    // 星点粒子（进入 hub 时启用，退出时隐藏）
    this._stars = this._buildStars()

    this.onResize = () => this.resize()
    window.addEventListener('resize', this.onResize)
    this.onVisible = () => {
      if (this.disposed || document.hidden) return
      cancelAnimationFrame(this.frameId)
      this.last = performance.now()
      this.frameId = requestAnimationFrame(this.frame)
    }
    document.addEventListener('visibilitychange', this.onVisible)

    this.resize()
    this.last = performance.now()
    this.frame = (now) => this.animate(now)
    this.frameId = requestAnimationFrame(this.frame)
    if (import.meta.env.DEV) window.__tennisStage = this
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3b5e2b, 1.3))

    const sun = new THREE.DirectionalLight(0xfff8e7, 2.3)
    sun.position.set(11, 22, 9)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -16
    sun.shadow.camera.right = 16
    sun.shadow.camera.top = 18
    sun.shadow.camera.bottom = -18
    sun.shadow.camera.near = 1
    sun.shadow.camera.far = 60
    sun.shadow.bias = -0.0006
    this.scene.add(sun)

    const fill = new THREE.DirectionalLight(0xbfe6ff, 0.42)
    fill.position.set(-12, 8, -10)
    this.scene.add(fill)

    // ★ 金属漆水的关键：从侧前方再补一盏软光，让拍框的金属感出来
    const rim = new THREE.DirectionalLight(0xffd8a8, 0.75)
    rim.position.set(-10, 5, -4)
    this.scene.add(rim)

    // 记录灯光引用，HubMode 会调暗它们以适配深色科幻场景
    this._sun = sun
    this._fill = fill
    this._rim = rim
    this._hemi = this.scene.children.find((c) => c.isHemisphereLight)
  }

  /** 建立 PMREM 环境贴图，让 MeshStandardMaterial 的 metalness 反射正常工作。 */
  buildEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
  }

  // ========= 背景 & 氛围 =========
  /** 构造一层远距离星点粒子（仅 400 点，零动态成本）。 */
  _buildStars() {
    const count = 400
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      // 半球壳：地面以上的球壳，距离约 200
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      // 上半球偏多
      const radius = 160 + Math.random() * 60
      const sinPhi = Math.sin(phi)
      positions[i * 3] = radius * sinPhi * Math.cos(theta)
      positions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) * 0.85 + 20
      positions[i * 3 + 2] = radius * sinPhi * Math.sin(theta)
      sizes[i] = 0.5 + Math.random() * 1.5
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    const mat = new THREE.PointsMaterial({
      color: 0xb5d8ff,
      size: 0.7,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    const pts = new THREE.Points(geo, mat)
    pts.visible = false
    this.scene.add(pts)
    return pts
  }

  /** 让灯光适配深色科幻背景（hub 用）。 */
  setSciLights(on) {
    if (on) {
      this._sun.intensity = 0.35
      this._sun.color.setHex(0x9bd4ff)
      this._fill.intensity = 0.12
      this._rim.intensity = 0.08
      this._hemi.intensity = 0.45
      this._hemi.color.setHex(0x1b2d4a)
      this._groundColor = this._hemi.groundColor.clone()
      this._hemi.groundColor.setHex(0x081214)
    } else {
      this._sun.intensity = 2.3
      this._sun.color.setHex(0xfff8e7)
      this._fill.intensity = 0.42
      this._rim.intensity = 0.75
      this._hemi.intensity = 1.3
      this._hemi.color.setHex(0xffffff)
      if (this._groundColor) this._hemi.groundColor.copy(this._groundColor)
    }
  }

  /** 覆盖背景为深色科幻风格。 */
  setSciBackground(on) {
    if (on) {
      this.scene.background = new THREE.Color(0x050d12)
      this.scene.fog = new THREE.FogExp2(0x050d12, 0.0048)
      this._stars.visible = true
      this.scene.environmentIntensity = 0.35   // ★ P1-12: 深色 hub 下调全局反射
      this.setSciLights(true)
    } else {
      this.scene.background = this._bgOrig.clone()
      this.scene.fog = new THREE.FogExp2(this._fogOrigColor.clone(), this._fogOrigDensity)
      this._stars.visible = false
      this.scene.environmentIntensity = 1.0    // ★ 恢复默认
      this.setSciLights(false)
    }
  }

  /** 展台模式深色背景（BallLabMode / GripMode 用）。雾关掉，让近距观察无雾干扰。 */
  setExhibitBackground(on) {
    if (on) {
      this.scene.background = new THREE.Color(0x0a1218)
      this.scene.fog = null
      this._stars.visible = false
      this.scene.environmentIntensity = 0.28   // ★ P1-12: 展台更暗
    } else {
      this.scene.background = this._bgOrig.clone()
      this.scene.fog = new THREE.FogExp2(this._fogOrigColor.clone(), this._fogOrigDensity)
      this.scene.environmentIntensity = 1.0    // ★ 恢复默认
    }
  }

  // ========= 自动环绕相机（HubMode 微动） =========
  setOrbit(opts) {
    if (!opts) {
      this.orbit = null
      return
    }
    this.orbit = {
      center: opts.center ?? new THREE.Vector3(0, 0.4, 0),
      radiusX: opts.radiusX ?? 42,
      radiusZ: opts.radiusZ ?? 42,
      height: opts.height ?? 34,
      speed: opts.speed ?? 0.05,
      angle: opts.angle ?? 0.6
    }
  }
  stopOrbit() {
    this.orbit = null
  }

  load(mode) {
    if (this.mode) {
      this.mode.group.removeFromParent()
      this.mode.dispose()
    }
    // 切换 mode 时重置环绕；HubMode 自己会在 onEnter 里 setOrbit
    this.orbit = null
    // 默认恢复到蓝天；HubMode.onEnter 会重新设成深色
    this.scene.background = this._bgOrig.clone()
    this.scene.fog = new THREE.FogExp2(this._fogOrigColor.clone(), this._fogOrigDensity)
    this._stars.visible = false
    this.mode = mode
    if (mode) {
      this.scene.add(mode.group)
      mode.onEnter()
    }
    return mode
  }

  applyCamera(presets, name, immediate = false) {
    const keys = Object.keys(presets)
    if (!keys.length) return
    const preset = presets[name] || presets[keys[0]]
    this.camGoal.copy(preset.pos)
    this.targetGoal.copy(preset.target)
    if (immediate) {
      this.camera.position.copy(this.camGoal)
      this.controls.target.copy(this.targetGoal)
      this.camBlend = 0
      this.controls.update()
      return
    }
    this.camBlend = 1
  }

  emit(payload) {
    this.onFrame?.(payload)
  }

  resize() {
    const width = this.canvas.clientWidth || 1
    const height = this.canvas.clientHeight || 1
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  animate(now) {
    if (this.disposed || document.hidden) return
    this.frameId = requestAnimationFrame(this.frame)
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now

    this.mode?.update(dt)

    // 自动环绕相机（仅在没有 camBlend 切换时生效；用户拖动 OrbitControls 后不会冲突，因为
    // 我们只在 camera 与 orbit 预设差距很小时才覆盖位置）
    if (this.orbit && this.camBlend <= 0) {
      this.orbit.angle += dt * this.orbit.speed
      const o = this.orbit
      const newX = o.center.x + Math.cos(o.angle) * o.radiusX
      const newZ = o.center.z + Math.sin(o.angle) * o.radiusZ
      const newY = o.height
      // 只当用户没怎么拖动 OrbitControls 时才平滑推进
      this.camera.position.lerp(new THREE.Vector3(newX, newY, newZ), 0.025)
      this.controls.target.copy(o.center)
    } else if (this.camBlend > 0) {
      this.camera.position.lerp(this.camGoal, 0.12)
      this.controls.target.lerp(this.targetGoal, 0.12)
      this.camBlend *= 0.9
      if (this.camBlend < 0.02) this.camBlend = 0
    }

    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frameId)
    document.removeEventListener('visibilitychange', this.onVisible)
    window.removeEventListener('resize', this.onResize)
    this.mode?.dispose()
    this.mode = null
    // 清理星点
    if (this._stars) {
      this._stars.geometry.dispose()
      this._stars.material.dispose()
      this._stars.removeFromParent()
      this._stars = null
    }
    this.controls.dispose()
    this.renderer.dispose()
  }
}
