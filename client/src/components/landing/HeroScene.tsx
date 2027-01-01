import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { NIFTY_WEEKLY, PAPERS, SNAPSHOT_DATE } from './snapshot'
import { CERT_H, CERT_W, certificateFonts, drawShare } from './certificate'
import type { Stock } from './certificate'

// Share certificates standing along the real 2026 NIFTY 50 line. The deck turns with the cursor and the
// card under it lifts out. Loaded lazily: see Hero in pages/Landing.tsx.
const STOCKS: Stock[] = ['petrol', 'haldi', 'paper']
const CARD_W = 2.5
const CARD_H = (CARD_W * CERT_H) / CERT_W

const min = Math.min(...NIFTY_WEEKLY)
const span = Math.max(...NIFTY_WEEKLY) - min
// t = 0 is January (far away), t = 1 is December (close to the viewer).
const path = new THREE.CatmullRomCurve3(NIFTY_WEEKLY.map((v, i) => {
    const t = i / (NIFTY_WEEKLY.length - 1)
    return new THREE.Vector3(-3.4 + t * 3.4, ((v - min) / span) * 0.9 - 0.9, -11 + t * 11)
}))

const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

function usePaperGeometry() {
    return useMemo(() => {
        const g = new THREE.PlaneGeometry(CARD_W, CARD_H, 28, 1)
        const pos = g.attributes.position
        for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / CARD_W + 0.5) * Math.PI) * 0.13)
        g.computeVertexNormals()
        return g
    }, [])
}

function Card({ index, geometry, still }: { index: number; geometry: THREE.BufferGeometry; still: boolean }) {
    const mesh = useRef<THREE.Mesh>(null)
    const lift = useRef(0)
    const [over, setOver] = useState(false)
    const maxAnisotropy = useThree(s => s.gl.capabilities.getMaxAnisotropy())
    const texture = useMemo(() => {
        const canvas = document.createElement('canvas')
        drawShare(canvas, PAPERS[index], STOCKS[index % 3], SNAPSHOT_DATE)
        const t = new THREE.CanvasTexture(canvas)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = maxAnisotropy
        return t
    }, [index, maxAnisotropy])
    useEffect(() => () => texture.dispose(), [texture])

    const home = useMemo(() => path.getPointAt(1 - index / (PAPERS.length - 1)).add(new THREE.Vector3(0, CARD_H / 2 + 0.03, 0)), [index])

    useFrame(({ clock }, dt) => {
        const m = mesh.current
        if (!m) return
        const k = still ? 1 : ease(7, dt)
        lift.current += ((over ? 1 : 0) - lift.current) * k
        // Cards are dealt in once, back to front.
        const since = clock.elapsedTime - (PAPERS.length - index) * 0.07
        const deal = still ? 0 : Math.pow(1 - Math.min(1, Math.max(0, since / 0.9)), 3)
        const sway = still ? 0 : Math.sin(clock.elapsedTime * 0.7 + index * 0.8) * 0.025
        m.position.set(home.x + deal * 5 + lift.current * 0.12, home.y + sway + lift.current * 0.3, home.z + lift.current * 0.35)
        m.rotation.set(-0.1, -0.42 + lift.current * 0.26 - deal * 0.9, 0.02 * (index % 2 ? 1 : -1))
    })

    return (
        <mesh
            ref={mesh}
            geometry={geometry}
            onPointerOver={e => { e.stopPropagation(); setOver(true) }}
            onPointerOut={() => setOver(false)}
        >
            <meshLambertMaterial map={texture} side={THREE.DoubleSide} />
        </mesh>
    )
}

function Deck({ still }: { still: boolean }) {
    const group = useRef<THREE.Group>(null)
    const geometry = usePaperGeometry()
    const pointer = useRef({ x: 0, y: 0 })
    const { size, camera } = useThree()
    useEffect(() => () => geometry.dispose(), [geometry])

    // Follow the cursor anywhere on the page, not only over the canvas.
    useEffect(() => {
        if (still) return
        const onMove = (e: PointerEvent) => {
            pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 }
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        return () => window.removeEventListener('pointermove', onMove)
    }, [still])

    // Wide screens: the deck sits right of the headline. Narrow: it is centred in its own block.
    const wide = size.width / size.height > 1.25
    useEffect(() => {
        camera.position.set(0, wide ? 2.9 : 2.2, wide ? 6.6 : 6.4)
        camera.lookAt(0, wide ? 0.1 : 0.35, wide ? -1.6 : -2)
        camera.updateProjectionMatrix()
    }, [camera, wide])

    useFrame((_, dt) => {
        const g = group.current
        if (!g) return
        const k = still ? 1 : ease(4, dt)
        g.rotation.y += (pointer.current.x * 0.14 - g.rotation.y) * k
        g.rotation.x += (pointer.current.y * 0.07 - g.rotation.x) * k
    })

    return (
        <group position={wide ? [2.05, 0, 0] : [0.75, 0, 0]}>
            <group ref={group}>
                {PAPERS.map((p, i) => <Card key={p.symbol} index={i} geometry={geometry} still={still} />)}
            </group>
        </group>
    )
}

export default function HeroScene({ still }: { still: boolean }) {
    const box = useRef<HTMLDivElement>(null)
    const [visible, setVisible] = useState(true)
    const [fontsReady, setFontsReady] = useState(false)

    useEffect(() => {
        let alive = true
        certificateFonts().then(() => { if (alive) setFontsReady(true) })
        const observer = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
        if (box.current) observer.observe(box.current)
        return () => { alive = false; observer.disconnect() }
    }, [])

    return (
        <div ref={box} className="absolute inset-0" aria-hidden="true">
            {fontsReady && (
                <Canvas
                    flat
                    dpr={[1, 2]}
                    camera={{ fov: 36, near: 0.1, far: 40 }}
                    gl={{ antialias: true, alpha: true }}
                    frameloop={!visible ? 'never' : still ? 'demand' : 'always'}
                >
                    <fog attach="fog" args={['#DCE7E8', 10, 24]} />
                    <ambientLight intensity={2.5} />
                    <directionalLight position={[-2, 3, 6]} intensity={0.9} />
                    <Deck still={still} />
                </Canvas>
            )}
        </div>
    )
}
