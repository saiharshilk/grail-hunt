import * as THREE from 'three';

/** One small cup on the sideboard for every finished collection. */
export class Trophies {
  readonly group = new THREE.Group();
  private cup = new THREE.LatheGeometry([[0, 0.03], [0.012, 0.03], [0.009, 0.05], [0.012, 0.062], [0.032, 0.085], [0.038, 0.13], [0.035, 0.13], [0.028, 0.088], [0, 0.075]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  private ear = new THREE.TorusGeometry(0.017, 0.0035, 6, 14);
  private foot = new THREE.CylinderGeometry(0.03, 0.034, 0.03, 20).translate(0, 0.015, 0);
  private gold = new THREE.MeshStandardMaterial({ color: '#e8b84a', metalness: 1, roughness: 0.24 });
  private base = new THREE.MeshStandardMaterial({ color: '#2b1f18', roughness: 0.5 });
  set(n: number) {
    this.group.clear();
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(), back = i % 2;
      g.add(new THREE.Mesh(this.cup, this.gold), new THREE.Mesh(this.foot, this.base));
      for (const s of [-1, 1]) { const e = new THREE.Mesh(this.ear, this.gold); e.position.set(s * 0.045, 0.108, 0); g.add(e); }
      g.position.set(-0.78 + Math.floor(i / 2) * 0.3 + back * 0.15, 0.74, 5.08 + back * 0.13);
      g.scale.setScalar(1.25 + ((i * 7) % 3) * 0.12);
      g.traverse((o) => { o.castShadow = true; });
      this.group.add(g);
    }
  }
}
