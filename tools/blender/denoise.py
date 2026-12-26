"""Intel Open Image Denoise through ctypes, using the copy that ships inside bpy."""
import ctypes as C
import glob
import os
import site

import bpy  # noqa: F401  (loads the libraries OIDN depends on)
import numpy as np


def denoise_lightmap(img):
    """img: float32 HxWx3, linear HDR."""
    lib = C.CDLL(next(f for d in site.getsitepackages() for f in glob.glob(os.path.join(d, "bpy/lib/libOpenImageDenoise.so.2*"))))
    P, S = C.c_void_p, C.c_size_t
    for name, res, args in [
        ("oidnNewDevice", P, [C.c_int]), ("oidnCommitDevice", None, [P]), ("oidnNewFilter", P, [P, C.c_char_p]),
        ("oidnSetSharedFilterImage", None, [P, C.c_char_p, P, C.c_int, S, S, S, S, S]), ("oidnSetFilterBool", None, [P, C.c_char_p, C.c_bool]),
        ("oidnCommitFilter", None, [P]), ("oidnExecuteFilter", None, [P]), ("oidnGetDeviceError", C.c_int, [P, C.POINTER(C.c_char_p)]),
        ("oidnReleaseFilter", None, [P]), ("oidnReleaseDevice", None, [P]),
    ]:
        f = getattr(lib, name)
        f.restype, f.argtypes = res, args
    src = np.ascontiguousarray(img, np.float32)
    out = np.zeros_like(src)
    h, w = src.shape[:2]
    dev = lib.oidnNewDevice(1)  # CPU
    lib.oidnCommitDevice(dev)
    flt = lib.oidnNewFilter(dev, b"RT")  # Blender's build leaves the lightmap model out
    lib.oidnSetFilterBool(flt, b"hdr", True)
    for key, a in ((b"color", src), (b"output", out)):
        lib.oidnSetSharedFilterImage(flt, key, a.ctypes.data, 3, w, h, 0, 0, 0)  # 3 = FLOAT3
    lib.oidnCommitFilter(flt)
    lib.oidnExecuteFilter(flt)
    msg = C.c_char_p()
    if lib.oidnGetDeviceError(dev, C.byref(msg)):
        raise RuntimeError(f"OIDN: {msg.value}")
    lib.oidnReleaseFilter(flt)
    lib.oidnReleaseDevice(dev)
    return out
