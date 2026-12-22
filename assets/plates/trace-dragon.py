"""Opus 5.6 세밀화의 용머리를 영상에 쓴 3D 모형에서 뽑는다. 결과는 dragon-opus56.txt이고 make-plates.mjs가 읽는다.
실행: /usr/bin/python3 assets/plates/trace-dragon.py   (numpy, scipy, contourpy, opencv 필요)
한 줄이 도형 하나다. o는 윤곽(칠하는 도형), h는 굵기가 변하는 명암 선(x,y,굵기)이며 숫자는 모두 10배한 정수다."""
import warnings; warnings.filterwarnings('ignore')
import numpy as np, cv2, contourpy, pathlib
from scipy import ndimage as nd
D = pathlib.Path(__file__).parent
b = (D / '../../claude_opus5_6/mv/web/dragon.bin').read_bytes(); n, k = np.frombuffer(b, 'u4', 2)
P = np.frombuffer(b, 'f4', n*3, 8).reshape(-1, 3); Nn = np.frombuffer(b, 'f4', n*3, 8+n*12).reshape(-1, 3); A = np.frombuffer(b, 'f4', n*2, 8+n*24).reshape(-1, 2); I = np.frombuffer(b, 'u4', k, 8+n*32).reshape(-1, 3)
S = 3; W = 640*S  # 640 좌표를 세 배로 그린다
yaw, pit = np.radians(-28), np.radians(-7)
Ry = np.array([[np.cos(yaw), 0, np.sin(yaw)], [0, 1, 0], [-np.sin(yaw), 0, np.cos(yaw)]]); Rx = np.array([[1, 0, 0], [0, np.cos(pit), -np.sin(pit)], [0, np.sin(pit), np.cos(pit)]]); R = Rx @ Ry
w = np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4],[0,1,1],[1,0,1],[1,1,0]], float); w /= w.sum(1, keepdims=True)
def mix(X): return np.concatenate([X, *(sum(X[I[:, j]]*q[j] for j in range(3)) for q in w)])
p = mix(P) @ R.T; q = mix(Nn) @ R.T; a = mix(A[:, :1])[:, 0]; m = np.concatenate([np.floor(A[:, 1]+.01), *([np.floor(A[I[:, 0], 1]+.01)]*len(w))])
sc = 88*S; cx, cy = 388*S, 268*S; X = np.round(cx+p[:, 0]*sc).astype(int); Y = np.round(cy-p[:, 1]*sc).astype(int); ok = (X >= 0)&(X < W)&(Y >= 0)&(Y < W); o = np.argsort(p[ok, 2]); yy, xx = Y[ok][o], X[ok][o]
def g(v): z = np.full((W, W), np.nan); z[yy, xx] = v[ok][o]; return z
Z = g(p[:, 2]); hole = np.isnan(Z); mask = nd.binary_closing(~hole, iterations=2); idx = nd.distance_transform_edt(hole, return_distances=False, return_indices=True)
f = lambda v: g(v)[tuple(idx)]
Z = nd.median_filter(f(p[:, 2]), 5); Nx, Ny, Nz = (nd.gaussian_filter(f(q[:, i]), 2.8) for i in range(3)); ao = nd.gaussian_filter(f(a), 2.2); M = nd.median_filter(f(m), 3)
L = np.array([-.35, .80, .48]); L /= np.linalg.norm(L); nn = np.sqrt(Nx**2+Ny**2+Nz**2)+1e-6; lam = np.clip((Nx*L[0]+Ny*L[1]+Nz*L[2])/nn, 0, 1)
H = L+np.array([0, 0, 1.]); H /= np.linalg.norm(H); sp = np.clip((Nx*H[0]+Ny*H[1]+Nz*H[2])/nn, 0, 1)**16
dark = np.clip(1.04-.76*lam-.85*sp-.42*(ao-.55), .10, 1.); dark = np.where(M == 2, dark*.35, dark); dark = np.where(M == 3, .30, dark)
Zs = np.where(mask, Z, -9.); jump = nd.maximum_filter(Zs, 3)-nd.minimum_filter(Zs, 3)
out = []
def shapes(e, tag, lo):
    c, h = cv2.findContours(e.astype('u1'), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); groups = {}
    for i, r in enumerate(c):
        root = i if h[0][i][3] < 0 else h[0][i][3]
        if cv2.contourArea(c[root]) < lo or len(r) < 8: continue
        r = cv2.approxPolyDP(r, 1.0, True)[:, 0]
        if len(r) > 2: groups.setdefault(root, []).append(' '.join(str(int(round(v*10/S))) for v in r.ravel()))
    out.extend(f"{tag} {'|'.join(v)}" for v in groups.values())
sil = cv2.approxPolyDP(max(cv2.findContours(mask.astype('u1'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len), 1.2, True)[:, 0]
shapes(mask, 'm', 60); shapes(M*mask == 3, 'e', 60)
edge = nd.gaussian_filter((jump > .11).astype(float), 1.1) > .42; shapes(edge, 'o', 45)
# 명암 선: 화면 높이에 깊이를 더한 값의 등고선. 형태를 따라 휜다
F = np.arange(W)[:, None]/S-nd.gaussian_filter(Z, 2.2)*26+np.arange(W)[None]/S*.18; bad = ~mask | (nd.maximum_filter(jump, 3) > .16); F = np.ma.array(F, mask=bad); gen = contourpy.contour_generator(z=F, name='serial'); GAP = 3.7
for c in np.arange(0, 900, GAP):
    for l in gen.lines(c):
        if len(l) < 14: continue
        l = l[::4]; d = nd.map_coordinates(dark, [l[:, 1], l[:, 0]], order=1); wd = nd.uniform_filter1d(d, 7, mode='nearest')*GAP*.86; wd = np.where(wd < .62, 0, wd)
        out.append('h '+' '.join(f'{int(round(u*10/S))} {int(round(v*10/S))} {int(round(t*10))}' for (u, v), t in zip(l, wd)))
(D/'dragon-opus56.txt').write_text('\n'.join(out)+'\n'); print(len(out), (D/'dragon-opus56.txt').stat().st_size//1024, 'KB', nd.find_objects(mask))
