import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Board } from "../../lib/types/board";
import type { View } from "./useOrbit";

const tau = Math.PI * 2;
const floor = -3.72;
const rise = 0.225;
const height = (level: number) => (6 - level) * rise;
const step = 0.135;

// Follow the outer envelope of overlapping, round bosses on each tier.
// Filling the centre gives a continuous injection-moulded shell.
function tier(board: Board, level: number) {
    const shape = new T.Shape();
    const cells = board.cells.flat().filter((cell) => cell.level <= level);
    for (let i = 0; i < 256; i++) {
        const a = (tau * i) / 256,
            x = Math.cos(a),
            z = Math.sin(a);
        let radius = 0;
        for (const cell of cells) {
            const u = cell.col - 2,
                v = cell.row - 2;
            const d = 0.565 ** 2 - (u * z - v * x) ** 2;
            if (d >= 0) radius = Math.max(radius, u * x + v * z + Math.sqrt(d));
        }
        if (i === 0) shape.moveTo(radius * x, radius * z);
        else shape.lineTo(radius * x, radius * z);
    }
    shape.closePath();
    return new T.ExtrudeGeometry(shape, {
        depth: rise - 0.024,
        bevelSize: 0.018,
        bevelThickness: 0.018,
        bevelSegments: 3,
    }).rotateX(-Math.PI / 2);
}

function turned(profile: number[][]) {
    return new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        48
    );
}

export function createModel(canvas: HTMLCanvasElement, board: Board) {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(),
        table = new T.Group(),
        camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
    scene.add(table);
    scene.add(new T.HemisphereLight(0xfffaff, 0xc2ccff, 1.65));
    const key = new T.DirectionalLight(0xfff8ed, 2.15);
    key.position.set(-4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { near: 0.1, far: 22, left: -5, right: 5, top: 5, bottom: -5 });
    key.shadow.normalBias = 0.018;
    key.shadow.bias = -0.00025;
    const rim = new T.DirectionalLight(0xe4f1ff, 1.85);
    rim.position.set(4, 4, -5);
    scene.add(key, rim);
    const materials = new Set<T.Material>(),
        geometries = new Set<T.BufferGeometry>();
    const plastic = (color: string) => new T.MeshPhongMaterial({ color, specular: 0x646c88, shininess: 50 });
    const blue = plastic("#2148be"),
        dark = plastic("#153294"),
        lip = plastic("#315fdd");
    function add(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
        geometries.add(g);
        materials.add(m);
        const mesh = new T.Mesh(g, m);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }
    const shade = document.createElement("canvas");
    shade.width = shade.height = 128;
    const brush = shade.getContext("2d")!;
    const fade = brush.createRadialGradient(64, 64, 6, 64, 64, 64);
    fade.addColorStop(0, "#14122370");
    fade.addColorStop(0.56, "#17142c41");
    fade.addColorStop(1, "#16132600");
    brush.fillStyle = fade;
    brush.fillRect(0, 0, 128, 128);
    const shadowTexture = new T.CanvasTexture(shade);
    shadowTexture.flipY = false;
    const shadow = add(
        scene,
        new T.PlaneGeometry(6, 6),
        new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
        0.22,
        floor,
        -0.08
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.castShadow = false;
    function foot(width: number, thickness: number) {
        const base = new RoundedBoxGeometry(width, thickness, width, 12, thickness * 0.48);
        const position = base.getAttribute("position");
        for (let i = 0; i < position.count; i++) {
            const x = position.getX(i),
                z = position.getZ(i);
            const dome = Math.max(0, 1 - (x * x + z * z) / 5);
            position.setXYZ(i, x * (1 - 0.034 * z * z), position.getY(i) + dome * 0.14, z * (1 - 0.034 * x * x));
        }
        base.computeVertexNormals();
        return base;
    }
    // A wide curved foot with a recessed lip, square socket and four gussets.
    add(table, foot(3.3, 0.28), dark, 0, floor + 0.14);
    add(table, foot(3.15, 0.16), blue, 0, floor + 0.26);
    add(table, new RoundedBoxGeometry(1.1, 0.13, 1.1, 4, 0.06), dark, 0, floor + 0.5);
    add(table, new RoundedBoxGeometry(0.32, 3.5, 0.32, 3, 0.045), dark, 0, -1.72);
    for (let i = 0; i < 4; i++) {
        const brace = new T.Shape();
        brace.moveTo(0, 0);
        brace.lineTo(0.52, 0);
        brace.quadraticCurveTo(0.13, 0.14, 0.13, 1.15);
        brace.lineTo(0, 1.15);
        add(
            table,
            new T.ExtrudeGeometry(brace, { depth: 0.055, bevelSize: 0.015, bevelThickness: 0.015 }).translate(
                0,
                0,
                -0.027
            ),
            blue,
            0,
            floor + 0.56
        ).rotation.y = (i * Math.PI) / 2;
    }
    for (let l = 5; l >= 1; l--) add(table, tier(board, l), blue, 0, height(l) - rise + 0.012);
    const seat = turned(
        [
            [0, 0],
            [0.405, 0],
            [0.425, 0.008],
            [0.432, 0.043],
            [0.44, 0.052],
            [0.478, 0.052],
            [0.49, 0.04],
            [0.49, -0.012],
        ].reverse()
    );
    const disc = turned([
        [0, 0],
        [0.351, 0],
        [0.382, 0.018],
        [0.395, 0.05],
        [0.395, 0.097],
        [0.384, 0.12],
        [0.365, 0.135],
        [0.335, 0.135],
        [0.322, 0.118],
        [0.15, 0.118],
        [0.13, 0.135],
        [0, 0.135],
    ]);
    const peg = turned([
        [0.132, 0],
        [0.132, 0.19],
        [0.125, 0.214],
        [0.11, 0.228],
        [0.085, 0.235],
        [0, 0.235],
    ]);
    const colors = {
        pink: plastic("#fa4383"),
        yellow: plastic("#ffbd09"),
        purple: plastic("#783fc2"),
        orange: plastic("#ff5724"),
    };
    const ring = new T.TorusGeometry(0.456, 0.032, 8, 48).rotateX(Math.PI / 2);
    const gold = new T.MeshBasicMaterial({ color: 0xffdf51 }),
        green = new T.MeshBasicMaterial({ color: 0x37edac });
    geometries.add(disc);
    geometries.add(peg);
    Object.values(colors).forEach((m) => materials.add(m));
    const targets = board.cells.flat().map((cell) => {
        const x = cell.col - 2,
            z = cell.row - 2,
            y = height(cell.level) + 0.008;
        add(table, seat, lip, x, y, z);
        const highlight = add(table, ring, gold, x, y + 0.062, z);
        const stack = new T.Group();
        stack.position.set(x, y + 0.012, z);
        table.add(stack);
        return { stack, highlight };
    });
    let previous = board;
    let frame = 0;
    let drop: { meshes: T.Mesh[]; start: number } | undefined;
    function update(next: Board) {
        drop = undefined;
        targets.forEach(({ stack }, index) => {
            const row = Math.floor(index / 5),
                col = index % 5;
            const cell = next.cells[row][col];
            stack.clear();
            cell.stack.forEach((piece, i) => {
                const brim = add(stack, disc, colors[piece.color], 0, i * step);
                if (i === cell.stack.length - 1) {
                    const pin = add(stack, peg, colors[piece.color], 0, (i + 1) * step - 0.02);
                    if (
                        cell.stack.length > previous.cells[row][col].stack.length &&
                        !matchMedia("(prefers-reduced-motion: reduce)").matches
                    )
                        drop = { meshes: [brim, pin], start: performance.now() };
                }
            });
        });
        previous = next;
    }
    update(board);
    function draw(next: Board, view: View, buttons: HTMLButtonElement[]) {
        const w = canvas.clientWidth,
            h = canvas.clientHeight;
        if (!w || !h) return;
        if (previous !== next) update(next);
        const size = new T.Vector2();
        renderer.getSize(size);
        if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
        const angle = (view.tilt * Math.PI) / 180,
            s = Math.sin(angle),
            c = Math.cos(angle);
        const unit = Math.min(w / 7.2, (h - 34) / 7.75) * view.zoom;
        camera.left = ((-0.5 - view.x) * w) / unit;
        camera.right = ((0.5 - view.x) * w) / unit;
        camera.top = ((0.5 + view.y) * h) / unit;
        camera.bottom = ((-0.5 + view.y) * h) / unit;
        const center = -0.91 * s;
        camera.position.set(0, center + 20 * c, 20 * s);
        camera.up.set(0, s, -c);
        camera.lookAt(0, center, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        table.rotation.y = (-view.spin * Math.PI) / 180;
        table.updateMatrixWorld();
        targets.forEach(({ stack, highlight }, i) => {
            const button = buttons[i];
            if (!button) return;
            const pos = new T.Vector3(0, 0.04 + Math.max(0, stack.children.length - 1) * step, 0);
            stack.localToWorld(pos).project(camera);
            const selected = button.dataset.scored === "true";
            highlight.visible = selected || !button.disabled;
            highlight.material = selected ? green : gold;
            const style = button.style;
            style.left = (pos.x + 1) * 50 + "%";
            style.top = (1 - pos.y) * 50 + "%";
            style.width = unit * 0.88 + "px";
            style.height = unit * Math.max(0.26, c * 0.88) + "px";
            style.zIndex = String(Math.round((1 - pos.z) * 10000));
            style.fontSize = Math.max(11, unit * 0.28) + "px";
        });
        paint();
    }
    function paint() {
        cancelAnimationFrame(frame);
        const elapsed = drop ? Math.min(1, (performance.now() - drop.start) / 330) : 1;
        if (drop) {
            const distance =
                elapsed < 0.72
                    ? 0.96 * (1 - (elapsed / 0.72) ** 2)
                    : 0.08 * Math.sin(((elapsed - 0.72) / 0.28) * Math.PI);
            for (const mesh of drop.meshes) {
                mesh.userData.rest ??= mesh.position.y;
                mesh.position.y = mesh.userData.rest + distance;
            }
            if (elapsed < 1) frame = requestAnimationFrame(paint);
            else drop = undefined;
        }
        renderer.render(scene, camera);
    }
    return {
        draw,
        dispose() {
            cancelAnimationFrame(frame);
            geometries.forEach((g) => g.dispose());
            materials.forEach((m) => m.dispose());
            shadowTexture.dispose();
            green.dispose();
            key.shadow.dispose();
            renderer.dispose();
        },
    };
}
