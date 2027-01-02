"""Makes src/exe/data/hosts.json: the code of ours that fills the table of hosts (HostCountry::init_default_table, VA 0x5f9970) from a list, and the
default list of the original exe (57 editions), read by running the original code. Needs gcc -m32 (or as), objcopy, unicorn:  python3 tools/hosts.py <clean cm0102.exe>"""
import json, os, struct, subprocess, sys, tempfile
from unicorn import Uc, UC_ARCH_X86, UC_MODE_32, UC_HOOK_CODE
from unicorn.x86_const import *
exe = open(sys.argv[1], "rb").read(); B = 0x400000; AT = 0x5f999f; TAIL = 0x5fa640; BACK = B
ROWS = 57
ASM = f"""
.intel_syntax noprefix
mov [esp+0x228], ebp
push esi
mov edx, [esi]
mov esi, offset TABLE
mov ebx, {ROWS}
row:
movzx eax, word ptr [esi]
mov eax, [eax+0x9c0000]
mov [edx], eax
mov ax, [esi+2]
mov [edx+4], ax
add esi, 4
add edx, 6
mov ecx, 6
bid:
movzx eax, word ptr [esi]
test eax, eax
jne named
or eax, -1
jmp put
named:
mov eax, [eax+0x9c0000]
put:
mov [edx], eax
add esi, 2
add edx, 4
dec ecx
jne bid
mov eax, [esi]
mov [edx], eax
add esi, 4
add edx, 4
dec ebx
jne row
pop esi
mov [esp+0x10], ebp
mov bl, 0xfd
jmp TAIL
"""
def build(table):
    with tempfile.TemporaryDirectory() as d:
        open(d + "/a.s", "w").write(ASM); subprocess.check_call(["as", "--32", "-o", d + "/a.o", d + "/a.s"])
        subprocess.check_call(["ld", "-m", "elf_i386", "-Ttext", hex(AT), "--defsym", f"TABLE={table}", "--defsym", f"TAIL={TAIL}", "-e", hex(AT), "-o", d + "/a.elf", d + "/a.o"], stderr=subprocess.DEVNULL)
        subprocess.check_call(["objcopy", "-O", "binary", "-j", ".text", d + "/a.elf", d + "/a.bin"]); return open(d + "/a.bin", "rb").read()
code = build(AT); code = build(AT + len(code))
# ---- the original list: each nation and competition global holds its own address while the code runs
def run(image, stop=TAIL):
    u = Uc(UC_ARCH_X86, UC_MODE_32); u.mem_map(B, 0x800000); u.mem_write(B, image[:0x6dc000]); u.mem_map(0x10000000, 0x100000); u.mem_map(0, 0x1000)
    for a in range(0x9cf000, 0x9d0000, 4): u.mem_write(a, struct.pack("<I", a))
    obj, rows, sp = 0x10000100, 0x10001000, 0x10080000
    u.mem_write(rows, b"\xff" * 0x800); u.mem_write(obj, struct.pack("<IH", rows, ROWS)); u.reg_write(UC_X86_REG_ECX, obj); u.reg_write(UC_X86_REG_ESP, sp)
    # Date::Date and Date::set: the day of the year, counted from 0
    def hook(u, a, size, _):
        if a in (0x54a110, 0x54a130):
            sp = u.reg_read(UC_X86_REG_ESP); ret, d, m, y = struct.unpack("<4I", u.mem_read(sp, 16)); n = 4 if a == 0x54a110 else 20
            if a == 0x54a130: u.mem_write(u.reg_read(UC_X86_REG_ECX), struct.pack("<HH", sum([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][:m]) + d - 1, y))
            u.reg_write(UC_X86_REG_ESP, sp + n); u.reg_write(UC_X86_REG_EIP, ret)
    u.hook_add(UC_HOOK_CODE, hook); u.emu_start(0x5f9970, stop)
    st = (u.reg_read(UC_X86_REG_EDI), u.reg_read(UC_X86_REG_EBP), u.reg_read(UC_X86_REG_EBX) & 255, u.reg_read(UC_X86_REG_ESI), u.reg_read(UC_X86_REG_ESP), bytes(u.mem_read(u.reg_read(UC_X86_REG_ESP) + 0x10, 4)), bytes(u.mem_read(u.reg_read(UC_X86_REG_ESP) + 0x228, 4)))
    return bytes(u.mem_read(rows, ROWS * 34)), st
def rows(b): return [[struct.unpack_from("<I", b, i)[0] & 0xffff, struct.unpack_from("<H", b, i + 4)[0], [0 if x == 0xffffffff else x & 0xffff for x in struct.unpack_from("<6I", b, i + 6)], b[i + 30], struct.unpack_from("<H", b, i + 31)[0], b[i + 33]] for i in range(0, len(b), 34)]
b, st = run(exe); L = rows(b)
t = b"".join(struct.pack("<HH6HBHB", c, y, *bids, k, day, every) for c, y, bids, k, day, every in L)
mine = bytearray(exe[:0x6dc000]); mine[AT - B:AT - B + len(code) + len(t)] = code + t; b2, st2 = run(bytes(mine))
assert AT + len(code) + len(t) <= TAIL and b2 == b and st == st2, (st, st2)
out = {"at": AT - B, "code": code.hex(), "room": TAIL - AT, "rows": L}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "exe", "data", "hosts.json"), "w"), separators=(",", ":"))
print(len(code), len(t), "of", TAIL - AT, st); [print([hex(r[0]), r[1], [hex(x) for x in r[2]], *r[3:]]) for r in L]
