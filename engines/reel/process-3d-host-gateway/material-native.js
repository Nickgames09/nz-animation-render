const st = (c, o = {}) => (M[c + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.05, side: T.DoubleSide, ...o }));
