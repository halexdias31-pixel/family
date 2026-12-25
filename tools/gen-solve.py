#!/usr/bin/env python3
# @family. -- tools/gen-solve.py EVERY GENERATED QUESTION WORKED OUT AGAIN, APART (owner, 25 Dec: "the owner must almost never meet an error;
# never a wrong score"). Reads the questions as tools/lib/qgen.js emit makes them (a JSON list: id, set, at, html, accept, wrong, words_lang),
# and never imports or copies the generator: each answer is worked out again from the question's own words, in exact fractions, by its own
# small solvers (arithmetic, equations, geometry, units, science relations, the periodic table, ionic formulae), and compared with the key.
# Also the words themselves: no unfilled slot, no NaN/undefined, no "1 boys", no float noise, no question twice in a set; and the planted
# wrong answer is never one of the key's own forms. Writes { counts, faults } as JSON. Run by tools/checks/gen-solve.js (CI, every push).
import json, re, sys, math, html as H
from fractions import Fraction as F
from collections import defaultdict, Counter

EL = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split()
NAMES = "hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminium silicon phosphorus sulfur chlorine argon potassium calcium scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium germanium arsenic selenium bromine krypton rubidium strontium yttrium zirconium niobium molybdenum technetium ruthenium rhodium palladium silver cadmium indium tin antimony tellurium iodine xenon caesium barium lanthanum cerium praseodymium neodymium promethium samarium europium gadolinium terbium dysprosium holmium erbium thulium ytterbium lutetium hafnium tantalum tungsten rhenium osmium iridium platinum gold mercury thallium lead bismuth polonium astatine radon francium radium actinium thorium protactinium uranium neptunium plutonium americium curium berkelium californium einsteinium fermium mendelevium nobelium lawrencium rutherfordium dubnium seaborgium bohrium hassium meitnerium darmstadtium roentgenium copernicium nihonium flerovium moscovium livermorium tennessine oganesson".split()
ALIAS = {'aluminum': 'aluminium', 'sulphur': 'sulfur', 'cesium': 'caesium'}
def zof(name):
    n = ALIAS.get(name.lower(), name.lower()); return NAMES.index(n) + 1 if n in NAMES else None
def group(z):
    # main groups only (GCSE numbering, noble gases 0); transition metals -> None
    periods = [(1, 2), (3, 10), (11, 18), (19, 36), (37, 54), (55, 86), (87, 118)]
    if z == 1: return 1
    if z == 2: return 0
    for a, b in periods[1:]:
        if not (a <= z <= b): continue
        k = z - a
        if b - a == 7:
            return [1, 2, 3, 4, 5, 6, 7, 0][k]
        if k <= 1: return k + 1
        tail = b - z  # 0 noble, 1 halogen...
        if tail <= 5: return [0, 7, 6, 5, 4, 3][tail]
        return None
GASES = {'H', 'He', 'N', 'O', 'F', 'Ne', 'Cl', 'Ar', 'Kr', 'Xe', 'Rn'}
LIQ = {'Br', 'Hg'}
NONMETAL = {'H', 'He', 'C', 'N', 'O', 'F', 'Ne', 'P', 'S', 'Cl', 'Ar', 'Se', 'Br', 'Kr', 'I', 'Xe', 'Rn'}
METALLOID = {'B', 'Si', 'Ge', 'As', 'Sb', 'Te', 'At', 'Po'}

def text(q): return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', q['html']))).strip()
def alts(q): return [a.strip() for a in (q.get('accept') or '').split('|') if a.strip() and not a.strip().startswith('rule:')]

NUM = r'-?\d+(?:\.\d+)?'
def num(s): s = s.replace('−', '-').replace(',', ''); return F(s)
def nums(s): return [num(x) for x in re.findall(NUM, s.replace('−', '-').replace(',', ''))]
def keynum(q):
    a = alts(q)
    if not a: return None
    s = a[0].replace('−', '-').replace(',', '')
    m = re.fullmatch(r'\s*(-?\d+)\s+(\d+)/(\d+)\s*.*', s)
    if m: return F(int(m[1])) + (1 if int(m[1]) >= 0 else -1) * F(int(m[2]), int(m[3]))
    m = re.match(r'\s*£?\s*(-?\d+(?:\.\d+)?)\s*/\s*(\d+)', s)
    if m: return F(m[1]) / int(m[2])
    m = re.search(r'(-?\d+(?:\.\d+)?)', s)
    return F(m[1]) if m else None

def rd(x, d):  # half away from zero, exact
    x = F(x) if not isinstance(x, float) else F(repr(x))
    k = F(10) ** d; v = abs(x) * k; n = math.floor(v + F(1, 2)); return (n if x >= 0 else -n) / k

SOLVERS = []
FIRST = []
def solver_first(pat, flags=re.I):
    def deco(fn): FIRST.append((re.compile(pat, flags), fn)); return fn
    return deco
def solver(pat, flags=re.I):
    def deco(fn): SOLVERS.append((re.compile(pat, flags), fn)); return fn
    return deco

def lin_solve(lhs, rhs, var):
    # solve linear equation in var, sides use + - * and numbers; exact
    def ev(s, xv):
        s = s.replace('−', '-').replace('×', '*').replace('÷', '/')
        s = re.sub(r'(\d)\s*' + var + r'\b', r'\1*' + var, s)
        s = re.sub(r'(\d|\))\s*\(', r'\1*(', s)
        s = re.sub(r'(\d+(?:\.\d+)?)', r'F("\1")', s)
        return eval(s, {'F': F, var: xv})
    a0 = ev(lhs, F(0)) - ev(rhs, F(0)); a1 = ev(lhs, F(1)) - ev(rhs, F(1))
    if a1 == a0: return None
    return -a0 / (a1 - a0)

def arith(expr):
    s = expr.replace('−', '-').replace('×', '*').replace('÷', '/').replace('²', '**2').replace('³', '**3')
    s = re.sub(r'√\s*(\d+(?:\.\d+)?)', r'sq(\1)', s)
    if not re.fullmatch(r'[\d\s+\-*/().sq]*', s): return None
    s = re.sub(r'(\d+(?:\.\d+)?)', r'F("\1")', s)
    def sq(v):
        r = math.isqrt(int(v)) if v.denominator == 1 else None
        return F(r) if r is not None and r * r == v else F(math.sqrt(v))
    try: return eval(s, {'F': F, 'sq': sq})
    except Exception: return None

# ---------- maths ----------
@solver_first(r'^A robot turns (\d+) right angles? (?:clockwise|anticlockwise), then (\d+) more\. How many right angles')
def _(m, q): return F(int(m[1]) + int(m[2]))
@solver_first(r'^Find the next term of the geometric sequence ((?:-?\d+, )+)…')
def _(m, q):
    v = [F(x) for x in re.findall(r'-?\d+', m[1])]; r = v[1] / v[0]
    return v[-1] * r if all(v[i + 1] == v[i] * r for i in range(len(v) - 1)) else 'BAD'
@solver_first(r'^Work out the missing number: (.+) = (.+?)(?: Give your answer in its simplest form\.)?$')
def _(m, q):
    l, r = m[1], m[2]
    fr = r'(?:-?\d+/\d+|\(-?\d+\)|-?\d+(?:\.\d+)?|\?)'
    mm = re.fullmatch(r'(%s) ([+\-−×÷]) (%s)' % (fr, fr), l.replace('−', '-'))
    if not mm or not re.fullmatch(fr, r.replace('−', '-')): return None
    a, op, b, c = mm[1], mm[2], mm[3], r.replace('−', '-')
    P = lambda x: F(x.strip('()'))
    if c == '?':
        a, b = P(a), P(b); return {'+': a + b, '-': a - b, '−': a - b, '×': a * b, '÷': a / b}[op]
    c = P(c)
    if a == '?':
        b = P(b); return {'+': c - b, '-': c + b, '−': c + b, '×': c / b, '÷': c * b}[op]
    a = P(a); return {'+': c - a, '-': a - c, '−': a - c, '×': c / a, '÷': a / c}[op]
@solver_first(r'^(-?\d*)x ([+\-−]) (\d*)y = (-?\d+) and (-?\d*)x ([+\-−]) (\d*)y = (-?\d+)\. What is ([xy])\?$')
def _(m, q):
    g = m.groups(); a = F(g[0] or 1); b = F(g[2] or 1) * (1 if g[1] == '+' else -1); c = F(g[3]); d = F(g[4] or 1); e = F(g[6] or 1) * (1 if g[5] == '+' else -1); f = F(g[7])
    det = a * e - b * d; return (c * e - b * f) / det if g[8] == 'x' else (a * f - c * d) / det
@solver_first(r'^Solve: (-?\d*)x ([+\-−]) (\d*)y = (-?\d+) and (-?\d*)x ([+\-−]) (\d*)y = (-?\d+)\. What is ([xy])\?$')
def _(m, q):
    g = m.groups(); a = F(g[0] or 1); b = F(g[2] or 1) * (1 if g[1] == '+' else -1); c = F(g[3]); d = F(g[4] or 1); e = F(g[6] or 1) * (1 if g[5] == '+' else -1); f = F(g[7])
    det = a * e - b * d; return (c * e - b * f) / det if g[8] == 'x' else (a * f - c * d) / det
@solver_first(r'^(-?\d+) ÷ x = (-?\d+)\. What is x\?$')
def _(m, q): return F(m[1]) / F(m[2])
@solver_first(r'^In the number ([\d.]+), what is the value of the digit (\d) in the (first|second|third) decimal place\?$')
def _(m, q):
    k = ['first', 'second', 'third'].index(m[3]) + 1; fp = m[1].partition('.')[2]
    return F(int(m[2]), 10 ** k) if len(fp) >= k and fp[k - 1] == m[2] else 'BAD'
@solver_first(r'^An? ([\w ]+?) has marks every (\d+) (\w+), starting at (\d+) \3\. The reading is (\d+) marks? above')
def _(m, q): return F(int(m[4]) + int(m[2]) * int(m[5]))
@solver_first(r'^How many (vertices|edges|faces) do (\d+) (\w+) \(([\w\- ]+)\) have altogether\?$')
def _(m, q):
    S = {'tetrahedrons': (6, 4, 4), 'tetrahedra': (6, 4, 4)}; s = S.get(m[3])
    return F(int(m[2]) * s[['edges', 'faces', 'vertices'].index(m[1])]) if s else None
@solver_first(r'^One (\w+) is (\d+) (\w+), another is (\d+) \3\. Which (holds more|holds less|is heavier|is lighter|is longer|is shorter|is taller)\? Give its measure\.$')
def _(m, q):
    a, b = int(m[2]), int(m[4]); big = m[5].split()[1] in ('more', 'heavier', 'longer', 'taller'); return F(max(a, b) if big else min(a, b)) if a != b else 'BAD'
@solver_first(r'^(\d+) (\w+) are shared equally between (\d+) (\w+)\.')
def _(m, q): v = F(int(m[1]), int(m[3])); return v if v.denominator == 1 else 'BAD'
@solver_first(r'^The point on the graph of y = x² ([+\-−]) (\d+) with x = (-?\d+) has what y-coordinate\?$')
def _(m, q): return F(int(m[3]) ** 2 + (1 if m[1] == '+' else -1) * int(m[2]))
@solver_first(r'^In a class, for every (\d+) (\w+) there (?:is|are) (\d+) (\w+)\. What fraction of the class are (\w+)\?$')
def _(m, q): a, b = int(m[1]), int(m[3]); return F(a, a + b) if m[5] == m[2] else F(b, a + b)
@solver_first(r'^What is (a quarter|a third|half|three quarters) of (\d+)')
def _(m, q): return {'a quarter': F(1, 4), 'a third': F(1, 3), 'half': F(1, 2), 'three quarters': F(3, 4)}[m[1]] * int(m[2])
@solver_first(r'^(\d+)(?: \+ \1)* is (\d+) (?:lots|groups) of \1\. Work out (\d+) × (\d+)\.$')
def _(m, q): return F(int(m[3]) * int(m[4])) if t_count(q, m[1]) == int(m[2]) else 'BAD'
@solver_first(r'^Which is (greater|smaller|larger): (-?[\d./]+) or (-?[\d./]+)\?$')
def _(m, q):
    a, b = F(m[2]), F(m[3])
    if a == b: return 'BAD'
    return ('STR', (m[2] if a > b else m[3]) if m[1] != 'smaller' else (m[2] if a < b else m[3]))
@solver_first(r'^The angles of a (triangle|quadrilateral) include ([\d°, and]+)\. Work out the size of the other angle\.$')
def _(m, q): return F(180 if m[1] == 'triangle' else 360) - sum(nums(m[2]))
@solver_first(r'^How many (weeks|days|months|hours|minutes|seconds) are there in (\d+) (years|weeks|days|hours|minutes)\?$')
def _(m, q):
    if m[1] == 'weeks' and m[3] == 'years': return F(52 * int(m[2]))
    if m[1] == 'days' and m[3] == 'weeks': return F(7 * int(m[2]))
    if m[1] == 'months' and m[3] == 'years': return F(12 * int(m[2]))
    S = {'seconds': 1, 'minutes': 60, 'hours': 3600, 'days': 86400, 'weeks': 604800}
    return F(int(m[2]) * S[m[3]], S[m[1]]) if m[1] in S and m[3] in S else None
@solver_first(r'^(\w+) has (\d+) (\w+)\. (?:She|He|They) (gives|loses|eats|uses|spends) (\d+)(?: away)?\.')
def _(m, q): return F(int(m[2]) - int(m[5]))
@solver_first(r'^Write (0\.\d+) in standard form\.$')
def _(m, q): return ('STD', F(m[1]))
@solver_first(r'^A chart shows how many (\w+): (.+)\. How many (more|fewer) (\w+) than (\w+) are there\?$')
def _(m, q):
    d = {k: int(v) for k, v in re.findall(r'([a-z]+) (\d+)', m[2])}; return F(abs(d[m[4]] - d[m[5]]))
@solver_first(r'^Write the number ([a-z\- ]+) in numerals\.$')
def _(m, q):
    return SOLVE_WORDS(m[1])
@solver_first(r'^Today is (\w+)\. What day (?:was it|will it be) (\d+) days? (ago|from now)\?$')
def _(m, q):
    D = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(); k = int(m[2]) * (-1 if m[3] == 'ago' else 1); return ('STR', D[(D.index(m[1]) + k) % 7])
@solver_first(r'^(\w+) ran a race in (\d+) seconds and (\w+) ran it in (\d+) seconds\. How long did the (slower|faster|quicker) runner take')
def _(m, q): a, b = int(m[2]), int(m[4]); return F(max(a, b) if m[5] == 'slower' else min(a, b)) if a != b else 'BAD'
@solver_first(r'^A right-angled triangle has shorter sides of (\d+) cm and (\d+) cm\. Work out the length of the hypotenuse\.')
def _(m, q): v = int(m[1]) ** 2 + int(m[2]) ** 2; r = math.isqrt(v); return F(r) if r * r == v else rd(math.sqrt(v), 1)
@solver_first(r'^Write (\d+) × ([a-z])( × \2)+ using index notation\.$')
def _(m, q): return ('ALG', m[1] + m[2] + '^' + str(text(q).count('× ' + m[2])))
@solver_first(r'^(\w+) has £(\d+\.\d\d)\. (?:She|He|They) spends? £(\d+\.\d\d)\. How much does (?:she|he|they) have left\?$')
def _(m, q): v = F(m[2]) - F(m[3]); return v if v >= 0 else 'BAD'
@solver_first(r'^5 miles is about 8 km\. About how many miles is (\d+) km\?$')
def _(m, q): return F(int(m[1]) * 5, 8)
@solver_first(r'^What is (\d+) ([÷×+\-−]) (\d+)\?$')
def _(m, q): return arith(m[1] + m[2] + m[3])
@solver_first(r'^True or false: (-?\d+) ([<>=]) (-?\d+) (and|or) (-?\d+) ([<>=]) (-?\d+)$')
def _(m, q):
    c = lambda a, o, b: {'<': a < b, '>': a > b, '=': a == b}[o]; x, y = c(int(m[1]), m[2], int(m[3])), c(int(m[5]), m[6], int(m[7]))
    return ('STR', 'True' if (x and y if m[4] == 'and' else x or y) else 'False')
@solver_first(r'^An isosceles triangle has an angle of (\d+)° between its two equal sides\.')
def _(m, q): return F(180 - int(m[1]), 2)
@solver_first(r'^A rectangle has a perimeter of (\d+) cm and one side (\d+) cm long\.')
def _(m, q): v = F(int(m[1]), 2) - int(m[2]); return v if v > 0 else 'BAD'
@solver_first(r'^A toy (\w+) is (\d+) cm long\. A model (\w+) is (\d+) times as long\.')
def _(m, q): return F(int(m[2]) * int(m[4]))
@solver_first(r'^Tickets cost £(\d+) each\. A family buys (\d+) tickets and uses a voucher for £(\d+) off\.')
def _(m, q): v = F(int(m[1]) * int(m[2]) - int(m[3])); return v if v > 0 else 'BAD'
@solver_first(r'^A (\w+) was (\d+) cm (tall|long)\. A smaller copy is 1/(\d+) of its (height|length)\.')
def _(m, q): return F(int(m[2]), int(m[4]))
@solver_first(r'^1 (inch|foot|pint|gallon|pound|ounce|mile) is about ([\d.]+) (\w+)\. About how many \3 is (\d+) (?:inches|feet|pints|gallons|pounds|ounces|miles)\?$')
def _(m, q): return F(m[2]) * int(m[4])
@solver_first(r'^On a clock face the hour hand is on the (\d+) and the minute hand points to the 12\.')
def _(m, q): return ('STR', f'{int(m[1])}:00')
@solver_first(r'^A (?:toy|.+?) costs (\d+)p\. (\w+) pays with a (\d+)p coin\.')
def _(m, q): return F(int(m[3]) - int(m[1])) if int(m[3]) > int(m[1]) else 'BAD'
@solver_first(r'^What is (\d+)/(\d+) of (\d+)')
def _(m, q): return F(int(m[1]), int(m[2])) * int(m[3])
@solver_first(r'^A bus leaves at (\d+):(\d\d) and arrives at (\d+):(\d\d)\. How many minutes')
def _(m, q): return F((int(m[3]) * 60 + int(m[4])) - (int(m[1]) * 60 + int(m[2])))
@solver_first(r'^Which number comes (next after|just before) (-?\d+)\?$')
def _(m, q): return F(int(m[2]) + (1 if m[1] == 'next after' else -1))
@solver_first(r'^The (work done|moment of a force|momentum) is')
def _(m, q): return None
def t_count(q, n): return text(q).split(' is ')[0].count(n)
def SOLVE_WORDS(s):
    W = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); T = {'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90}
    tot = cur = 0
    for w in re.split(r'[\s\-]+', s):
        if w in W: cur += W.index(w)
        elif w in T: cur += T[w]
        elif w == 'hundred': cur *= 100
        elif w == 'thousand': tot += cur * 1000; cur = 0
        elif w == 'and': pass
        else: return None
    return F(tot + cur)

@solver(r'^Work out (?:in your head: )?(-?[\d\s.+\-−×÷*/()√²³]+?)\.?$')
def _(m, q): return arith(m[1])
@solver(r'^(?:Calculate|Use a (?:formal )?written (?:column )?method to work out|Use a times-table fact to work out) ([\d\s.+\-−×÷]+)$')
def _(m, q): return arith(m[1])
@solver(r'^Work out the missing number: (.+) = (.+?)(?: Give your answer in its simplest form\.)?$')
def _(m, q):
    l, r = m[1].replace('?', 'z'), m[2].replace('?', 'z')
    if '/' in l + r and 'z' in l + r and not re.search(r'[×÷]', l + r):
        pass
    try:
        return lin_solve(l.replace('/', '/'), r, 'z')
    except Exception: return None
@solver(r'^Find the missing number: (.+) = (.+)$')
def _(m, q): return lin_solve(m[1].replace('?', 'z'), m[2].replace('?', 'z'), 'z')
@solver(r'^Find the missing number that makes both sides equal: (.+) = (.+)$')
def _(m, q): return lin_solve(m[1].replace('?', 'z'), m[2].replace('?', 'z'), 'z')
@solver(r'^Fill the gap: (.+) = (.+)$')
def _(m, q): return lin_solve(m[1].replace('?', 'z'), m[2].replace('?', 'z'), 'z')
@solver(r'^(.+?) = (.+?)\. What is ([a-z])\?$')
def _(m, q): return lin_solve(m[1], m[2], m[3])
@solver(r'^Solve ([a-z]) ([+\-−]) (\d+) ([<>≤≥]) (-?\d+)\.$')
def _(m, q): return None if False else ('INEQ', m[1], (F(m[5]) - F(m[3])) if m[2] == '+' else (F(m[5]) + F(m[3])), m[4])
@solver(r'^Use (\w) = (.+?) to work out \1 when (.+)\.$')
def _(m, q):
    env = {k: F(v.replace('−', '-')) for k, v in re.findall(r'(\w) = (-?[\d.]+)', m[3])}
    s = m[2].replace('²', '**2').replace('½', '(1/2)')
    s = re.sub(r'(\d|\))\s*([a-z(])', r'\1*\2', s); s = re.sub(r'([a-z])\s*([a-z(])', r'\1*\2', s); s = re.sub(r'([a-z])\s*([a-z(])', r'\1*\2', s)
    s = re.sub(r'(\d+(?:\.\d+)?)', r'F("\1")', s)
    return eval(s, {'F': F, **env})
@solver(r'^f\(x\) = (.+)\. Work out f\((-?\d+)\)\.$')
def _(m, q):
    s = re.sub(r'(\d)x', r'\1*x', m[1].replace('−', '-').replace('²', '**2')); return eval(s, {'x': F(m[2])})
@solver(r'^Work out the value of (.+) when x = (-?\d+) and y = (-?\d+)\.$')
def _(m, q):
    s = re.sub(r'(\d)([xy])', r'\1*\2', m[1].replace('−', '-').replace('²', '**2')); return eval(s, {'x': F(m[2]), 'y': F(m[3])})
@solver(r'^Work out the gradient of the straight line through \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)\.$')
def _(m, q): a, b, c, d = map(F, m.groups()); return (d - b) / (c - a)
@solver(r'^Find the midpoint of the line from \((-?\d+), (-?\d+)\) to \((-?\d+), (-?\d+)\)\.$')
def _(m, q): a, b, c, d = map(F, m.groups()); return ('PT', (a + c) / 2, (b + d) / 2)
@solver(r'^The nth term of a sequence is (-?\d*)n ([+\-−]) (\d+)\. Work out the (\d+)\w\w term\.$')
def _(m, q): a = F(m[1] or 1); b = F(m[3]) * (1 if m[2] == '+' else -1); return a * int(m[4]) + b
@solver(r'^I think of a number\. I multiply it by (\d+) and then (add|subtract) (\d+)\. The answer is (-?\d+)\.')
def _(m, q): return (F(m[4]) - (F(m[3]) if m[2] == 'add' else -F(m[3]))) / F(m[1])
@solver(r'^I think of a number\. I (add|subtract) (\d+) and then (multiply|divide) by (\d+)\. The answer is (-?\d+)\.')
def _(m, q):
    v = F(m[5]); v = v / F(m[4]) if m[3] == 'multiply' else v * F(m[4]); return v - F(m[2]) if m[1] == 'add' else v + F(m[2])
@solver(r'^The point on the graph of y = (-?\d*)x ([+\-−]) (\d+) with x = (-?\d+) has what y-coordinate\?$')
def _(m, q): return F(m[1] or 1) * F(m[4]) + F(m[3]) * (1 if m[2] == '+' else -1)
@solver(r'^The graphs of y = (-?\d*)x ([+\-−]) (\d+) and y = (-?\d*)x ([+\-−]) (\d+) cross')
def _(m, q):
    a = F(m[1] or 1); b = F(m[3]) * (1 if m[2] == '+' else -1); c = F(m[4] or 1); d = F(m[6]) * (1 if m[5] == '+' else -1); return (d - b) / (a - c)
@solver(r'^Find an expression for the nth term of the sequence (-?\d+), (-?\d+), (-?\d+), (-?\d+)')
def _(m, q): a, b, c, d = map(int, m.groups()); return ('NTH', b - a, a - (b - a)) if b - a == c - b == d - c else 'BAD'
@solver(r'^Find the next term of the geometric sequence (-?\d+), (-?\d+), (-?\d+)')
def _(m, q): a, b, c = map(F, m.groups()); return c * (b / a) if b / a == c / b else 'BAD'
@solver(r'^x and y are whole numbers with (\d+)x \+ y = (\d+)\. If x = (\d+), what is y\?$')
def _(m, q): return F(m[2]) - F(m[1]) * F(m[3])
@solver(r'outcomes are there\?$')
def _(m, q):
    n = re.findall(r'(\d+) equal sections|(\d+) faces|(\d+)-sided|(\d+) cards', text(q)); v = [int(next(x for x in t if x)) for t in n]
    t = text(q); c = 2 if 'coin' in t else None
    if len(v) == 2: return F(v[0] * v[1])
    if len(v) == 1 and c: return F(v[0] * 2)
    return None
@solver(r'^Write (\d+) × x( × x)+ using index notation\.$')
def _(m, q): return ('ALG', m[1] + 'x^' + str(text(q).count('× x')))
@solver(r'^Each term of a sequence is the sum of the two terms before it\. The sequence starts ([\d, ]+), \.\.\.')
def _(m, q):
    v = list(map(int, re.findall(r'\d+', m[1]))); ok = all(v[i] == v[i - 1] + v[i - 2] for i in range(2, len(v))); return F(v[-1] + v[-2]) if ok else 'BAD'
@solver(r'^Solve the simultaneous equations (-?\d*)x ([+\-−]) (\d*)y = (-?\d+) and (-?\d*)x ([+\-−]) (\d*)y = (-?\d+)$')
def _(m, q):
    g = m.groups(); a = F(g[0] or 1); b = F(g[2] or 1) * (1 if g[1] == '+' else -1); c = F(g[3]); d = F(g[4] or 1); e = F(g[6] or 1) * (1 if g[5] == '+' else -1); f = F(g[7])
    det = a * e - b * d; return ('XY', (c * e - b * f) / det, (a * f - c * d) / det)
@solver(r'^The bearing of B from A is (\d{3})°\. Work out the bearing of A from B\.$')
def _(m, q): return F((int(m[1]) + 180) % 360)
@solver(r'angles meet at a point\. \w+ of them are ([\d°, and]+)\. Work out')
def _(m, q): return 360 - sum(nums(m[1]))
@solver(r'^The angles of a triangle include (\d+)° and (\d+)°')
def _(m, q): return 180 - F(m[1]) - F(m[2])
@solver(r'^The interior angles of an? (\w+(?:-\w+)?) are ([\d°, and]+?) and x\. Work out x\.$')
def _(m, q):
    n = {'triangle': 3, 'quadrilateral': 4, 'pentagon': 5, 'hexagon': 6, 'heptagon': 7, 'octagon': 8, 'nonagon': 9, 'decagon': 10}[m[1]]
    v = nums(m[2]); return F((n - 2) * 180) - sum(v) if len(v) == n - 1 else 'BAD'
@solver(r'^A sector of a circle has radius (\d+) cm and angle (\d+)°\. Work out its area\. Give your answer in terms of π\.$')
def _(m, q): return ('PI', F(int(m[1]) ** 2 * int(m[2]), 360))
@solver(r'sides of (\d+) cm and (\d+) cm with an angle of (\d+)° between them\. .*1 decimal place')
def _(m, q): return rd(0.5 * int(m[1]) * int(m[2]) * math.sin(math.radians(int(m[3]))), 1)
@solver(r'^A cuboid measures (\d+) cm by (\d+) cm by (\d+) cm\. Work out its (total surface area|volume)\.$')
def _(m, q): a, b, c = int(m[1]), int(m[2]), int(m[3]); return F(2 * (a * b + b * c + a * c)) if 'surface' in m[4] else F(a * b * c)
@solver(r'^A rectangle is (\d+) (\w+) long and (\d+) \2 wide\. (?:Work out its area|What is its perimeter)')
def _(m, q): a, b = int(m[1]), int(m[3]); return F(a * b) if 'area' in text(q) else F(2 * (a + b))
@solver(r'^A triangle has a base of (\d+) cm and a perpendicular height of (\d+) cm\. Work out its area\.$')
def _(m, q): return F(int(m[1]) * int(m[2]), 2)
@solver(r'^In a right-angled triangle, the hypotenuse is (\d+) cm and the side (adjacent|opposite) to angle x is (\d+) cm\..*1 decimal place')
def _(m, q):
    h, s = int(m[1]), int(m[3])
    if s >= h: return 'BAD'
    return rd(math.degrees(math.acos(s / h) if m[2] == 'adjacent' else math.asin(s / h)), 1)
@solver(r'^In a right-angled triangle, the side opposite angle x is (\d+) cm and the side adjacent to it is (\d+) cm\..*1 decimal place')
def _(m, q): return rd(math.degrees(math.atan(int(m[1]) / int(m[2]))), 1)
@solver(r'^In a right-angled triangle, one of the angles is (\d+)°\. The (hypotenuse|side adjacent to the \1° angle|side opposite the \1° angle) is (\d+) cm long\. Work out the length of the (hypotenuse|side opposite the \1° angle|side adjacent to the \1° angle)\. Give your answer to 1 decimal place\.$')
def _(m, q):
    a = math.radians(int(m[1])); L = int(m[3]); g, w = m[2][:9], m[4][:9]
    toH = {'hypotenus': 1, 'side adja': math.cos(a), 'side oppo': math.sin(a)}
    return rd(L / toH[g] * toH[w], 1)
@solver(r'^A right-angled triangle has (?:a hypotenuse of (\d+) cm and another side of (\d+) cm|two shorter sides of (\d+) cm and (\d+) cm)\. Work out the length of the (?:third side|hypotenuse)\.')
def _(m, q):
    if m[1]: h, s = int(m[1]), int(m[2]); v = h * h - s * s
    else: v = int(m[3]) ** 2 + int(m[4]) ** 2
    r = math.isqrt(v); return F(r) if r * r == v else rd(math.sqrt(v), 1)
@solver(r'^Two shapes are similar\. The lengths of the larger are (\d+) times the lengths of the smaller\. The (smaller|larger) has an? (area|volume) of (\d+) cm.\. Work out the \3 of the (smaller|larger)\.$')
def _(m, q):
    k = F(int(m[1])) ** (2 if m[3] == 'area' else 3); v = F(int(m[4])); return v * k if m[2] == 'smaller' else v / k
@solver(r'^Two rectangles are similar\. The smaller is (\d+) cm wide and (\d+) cm long\. The larger is (\d+) cm wide\. How long is the larger rectangle\?$')
def _(m, q): return F(int(m[2]) * int(m[3]), int(m[1]))
@solver(r'^Convert (-?[\d.]+) (\w+) to (\w+)\.$')
def _(m, q):
    U = {'mm': F(1, 1000), 'millimetres': F(1, 1000), 'cm': F(1, 100), 'centimetres': F(1, 100), 'm': F(1), 'metres': F(1), 'km': F(1000), 'kilometres': F(1000),
         'g': F(1), 'grams': F(1), 'kg': F(1000), 'kilograms': F(1000), 'mg': F(1, 1000), 'milligrams': F(1, 1000), 'ml': F(1, 1000), 'millilitres': F(1, 1000), 'l': F(1), 'litres': F(1), 'cl': F(1, 100), 'centilitres': F(1, 100), 'tonnes': F(10**6)}
    if m[2] not in U or m[3] not in U: return None
    return F(m[1]) * U[m[2]] / U[m[3]]
@solver(r'^How many (\w+) are there in (\d+) (\w+)\?$')
def _(m, q):
    S = {'seconds': 1, 'minutes': 60, 'hours': 3600, 'days': 86400, 'weeks': 604800}
    M = {'months': 1, 'years': 12}
    a, b = m[1], m[3]
    if a in S and b in S: return F(int(m[2]) * S[b], S[a])
    if a in M and b in M: return F(int(m[2]) * M[b], M[a])
    if a == 'days' and b == 'weeks': return F(int(m[2]) * 7)
    return None
@solver(r'^One (\w+) is (\d+) (\w+), another is (\d+) \3\. Which (\w+)\? Give its measure\.$')
def _(m, q):
    a, b = int(m[2]), int(m[4])
    big = m[5] in ('heavier', 'longer', 'taller', 'more', 'larger')
    return F(max(a, b) if big else min(a, b)) if a != b else 'BAD'
@solver(r'^Round (-?[\d.]+) to (\d+) significant figures?\.$')
def _(m, q):
    x = F(m[1]); n = int(m[2]); e = math.floor(math.log10(abs(float(x)))); return rd(x, n - 1 - e)
@solver(r'^Round (-?[\d.]+) to (\d+) decimal places?\.$')
def _(m, q): return rd(F(m[1]), int(m[2]))
@solver(r'^Round (-?[\d.]+) to the nearest (\d+)\.$')
def _(m, q): k = int(m[2]); return rd(F(m[1]) / k, 0) * k
@solver(r'^Estimate ([\d.]+) ([×÷+\-−]) ([\d.]+) by rounding each number to 1 significant figure\.$')
def _(m, q):
    def s1(x): x = F(x); e = math.floor(math.log10(float(x))); return rd(x, -e)
    a, b = s1(m[1]), s1(m[3]); return {'×': a * b, '÷': a / b, '+': a + b, '-': a - b, '−': a - b}[m[2]]
@solver(r'^A length is (\d+) (\w+), correct to the nearest (\w+)\. Write down its (lower|upper) bound\.$')
def _(m, q):
    step = {'centimetre': 1, 'metre': 1, 'millimetre': 1, 'kilometre': 1, 'gram': 1, 'kilogram': 1, '10': 10}.get(m[3]); 
    if step is None: return None
    return F(int(m[1])) + (F(-step, 2) if m[4] == 'lower' else F(step, 2))
@solver(r'^In the number ([\d.]+), what is the value of the digit (\d) in the (\w+(?: \w+)?) place\?$')
def _(m, q):
    P = {'ones': 0, 'tens': 1, 'hundreds': 2, 'thousands': 3, 'ten thousands': 4, 'hundred thousands': 5, 'millions': 6, 'tenths': -1, 'hundredths': -2, 'thousandths': -3}
    p = P.get(m[3]); n = m[1]; ip, _, fp = n.partition('.')
    if p is None: return None
    d = ip[len(ip) - 1 - p] if p >= 0 and p < len(ip) else (fp[-p - 1] if p < 0 and -p <= len(fp) else None)
    if d != m[2]: return 'BAD'
    return F(int(d)) * F(10) ** p
@solver(r'^In the number (\d+), what is the value of the digit in the (\w+(?: \w+)?) place\?$')
def _(m, q):
    P = {'ones': 0, 'tens': 1, 'hundreds': 2, 'thousands': 3, 'ten thousands': 4, 'hundred thousands': 5, 'millions': 6}
    p = P[m[2]]; n = m[1]; return F(int(n[len(n) - 1 - p])) * 10 ** p
@solver(r'^Which is greater: (-?[\d./]+) or (-?[\d./]+)\?$')
def _(m, q): a, b = F(m[1]), F(m[2]); return ('STR', m[1] if a > b else m[2]) if a != b else 'BAD'
@solver(r'^Which is the (largest|smallest): ([\d., or]+)\?$')
def _(m, q):
    v = re.findall(r'-?\d+(?:\.\d+)?', m[2]); f = [F(x) for x in v]
    if len(set(f)) != len(f): return 'BAD'
    i = f.index(max(f) if m[1] == 'largest' else min(f)); return ('STR', v[i])
@solver(r'^Write (\d+)% as a fraction with denominator 100\.$')
def _(m, q): return ('STR', m[1] + '/100')
@solver(r'^Write ([\d.]+) as a fraction with denominator (\d+)\.$')
def _(m, q): return ('STR', str(F(m[1]) * int(m[2])) + '/' + m[2]) if (F(m[1]) * int(m[2])).denominator == 1 else 'BAD'
@solver(r'^Write ([\d.]+) as a percentage\.$')
def _(m, q): return F(m[1]) * 100
@solver(r'^Write (\d+)% as a decimal\.$')
def _(m, q): return F(m[1]) / 100
@solver(r'^Write (\d+)/(\d+) as a (decimal|percentage)\.$')
def _(m, q): v = F(int(m[1]), int(m[2])); return v if m[3] == 'decimal' else v * 100
@solver(r'^Find the lowest common multiple \(LCM\) of (\d+) and (\d+)\.$')
def _(m, q): return F(math.lcm(int(m[1]), int(m[2])))
@solver(r'^Find the highest common factor \(HCF\) of (\d+) and (\d+)\.$')
def _(m, q): return F(math.gcd(int(m[1]), int(m[2])))
@solver(r'^Write (\d+)/(\d+) as a mixed number\.$')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver(r'^Work out (\d+)/(\d+) of £?(\d+)\.$')
def _(m, q): return F(int(m[1]), int(m[2])) * int(m[3])
@solver(r'^Work out (\d+(?:\.\d+)?)% of £?(\d+(?:\.\d+)?)\.$')
def _(m, q): return F(m[1]) / 100 * F(m[2])
@solver(r'^What is half of (\d+)')
def _(m, q): return F(int(m[1]), 2)
@solver(r'^What is 1/(\d+) of (\d+)')
def _(m, q): return F(int(m[2]), int(m[1]))
@solver(r'^Count (on|back) in (tenths|hundredths|\d+s|steps of \d+): (-?[\d.]+), (-?[\d.]+), (-?[\d.]+), … What number comes next\?$')
def _(m, q):
    a, b, c = F(m[3]), F(m[4]), F(m[5]); d = b - a
    st = {'tenths': F(1, 10), 'hundredths': F(1, 100)}.get(m[2]) or F(re.search(r'\d+', m[2])[0])
    if c - b != d or abs(d) != st or (d > 0) != (m[1] == 'on'): return 'BAD'
    return c + d
@solver(r'^A number line from (\d+) to (\d+) is split into (\d+) equal parts\. An arrow points to the mark (\d+) parts? after \1\.')
def _(m, q): return F(int(m[1])) + F(int(m[4]) * (int(m[2]) - int(m[1])), int(m[3]))
@solver(r'^A number line starts at (-?\d+) and its marks go up in (\d+)s\. An arrow points to the mark (\d+) steps? after \1\.')
def _(m, q): return F(int(m[1]) + int(m[2]) * int(m[3]))
@solver(r'^£(\d+) is invested for (\d+) years? at (\d+(?:\.\d+)?)% per year (simple|compound) interest\. (?:How much interest is earned|Work out the total value)')
def _(m, q):
    P, n, r = F(m[1]), int(m[2]), F(m[3]) / 100
    if m[4] == 'simple': return P * r * n if 'interest is earned' in text(q) else P * (1 + r * n)
    v = P * (1 + r) ** n
    return rd(v, 2) if 'nearest penny' in text(q) or v.denominator != 1 else v
@solver(r'^(Increase|Decrease) £?(\d+(?:\.\d+)?) by (\d+(?:\.\d+)?)%\.$')
def _(m, q): return F(m[2]) * (1 + (1 if m[1] == 'Increase' else -1) * F(m[3]) / 100)
@solver(r'^At (\w+) the temperature was (-?\d+)°C\. By .+ it had (fallen|risen) by (\d+) degrees?\.')
def _(m, q): return F(m[2]) + (-1 if m[3] == 'fallen' else 1) * F(m[4])
@solver(r'^Write (\d+) in standard form\.$')
def _(m, q): return ('STD', F(m[1]))
@solver(r'^Write ([\d.]+) × 10\^?(-?\d+) as an ordinary number\.$')
def _(m, q): return F(m[1]) * F(10) ** int(m[2])
@solver(r'^Use a calculator to work out √(\d+)\. Give your answer to (\d) decimal places\.$')
def _(m, q): return rd(math.sqrt(int(m[1])), int(m[2]))
@solver(r'^Between any two fractions .* halfway between (\d+)/(\d+) and (\d+)/(\d+)\.$')
def _(m, q): return (F(int(m[1]), int(m[2])) + F(int(m[3]), int(m[4]))) / 2
@solver(r'^In a class of (\d+) students, (\d+) play (\w+), (\d+) play (\w+) and (\d+) play both\. How many play neither\?$')
def _(m, q): v = F(int(m[1]) - int(m[2]) - int(m[4]) + int(m[6])); return v if v >= 0 and int(m[6]) <= min(int(m[2]), int(m[4])) else 'BAD'
@solver(r'^(\d+) (\w+) cost £(\d+(?:\.\d+)?)\. How much do (\d+) \2 cost\?$')
def _(m, q): return F(m[3]) / int(m[1]) * int(m[4])
@solver(r'^(\d+) (\w+) take (\d+) (\w+) to .+\. How many \4 would (\d+) \2 take')
def _(m, q): return F(int(m[1]) * int(m[3]), int(m[5]))
@solver(r'^A (\w+) travels (\d+) (km|miles|m) in (\d+) (hours|seconds)\. Work out its average speed')
def _(m, q): return F(int(m[2]), int(m[4]))
@solver(r'^A block has a mass of (\d+) g and a volume of (\d+) cm³\. Work out its density')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver(r'At the start it holds|holds (\d+) litres of water at the start\. .* After (\d+) minutes it holds (\d+) litres')
def _(m, q): return F(int(m[3]) - int(m[1]), int(m[2])) if m[1] else None
@solver(r'^Write (\d+) as a fraction of (\d+)\. Give your answer in its simplest form\.$')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver(r'^The ratio of (\w+) to (\w+) in .+ is (\d+) : (\d+)\. There are (\d+) (\w+)\. How many (\w+) are there\?$')
def _(m, q):
    a, b, n = int(m[3]), int(m[4]), int(m[5]); return F(n * b, a) if m[6] == m[1] else F(n * a, b)
@solver(r'^Share £(\d+) between (\w+) and (\w+) in the ratio (\d+) : (\d+)\.')
def _(m, q): t, a, b = int(m[1]), int(m[4]), int(m[5]); return ('LIST', [F(t * a, a + b), F(t * b, a + b)])
@solver(r'^In a class, for every (\d+) (\w+) there are (\d+) (\w+)\. What fraction of the class are \2\?$')
def _(m, q): return F(int(m[1]), int(m[1]) + int(m[3]))
@solver(r'^A bus leaves at (\d\d):(\d\d) and arrives at (\d\d):(\d\d)\. How many minutes')
def _(m, q): return F((int(m[3]) * 60 + int(m[4])) - (int(m[1]) * 60 + int(m[2])))
@solver(r'^(\d+) people were asked .* (\d+) chose (\w+)\. In a pie chart .* what angle')
def _(m, q): return F(360 * int(m[2]), int(m[1]))
@solver(r'^A point is at \((-?\d+), (-?\d+)\)\. It is translated (\d+) units? (left|right) and (\d+) units? (up|down)\.')
def _(m, q):
    x, y = int(m[1]), int(m[2]); x += int(m[3]) * (1 if m[4] == 'right' else -1); y += int(m[5]) * (1 if m[6] == 'up' else -1); return ('PT', F(x), F(y))
@solver(r'^Three corners of a rectangle are at \((-?\d+), (-?\d+)\), \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)\.')
def _(m, q):
    p = [(int(m[i]), int(m[i + 1])) for i in (1, 3, 5)]
    for i in range(3):
        a, b, c = p[i], p[(i + 1) % 3], p[(i + 2) % 3]
        if (b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1]) == 0: return ('PT', F(b[0] + c[0] - a[0]), F(b[1] + c[1] - a[1]))
    return 'BAD'
@solver(r'^The point \((-?\d+), (-?\d+)\) is reflected in the ([xy])-axis\.')
def _(m, q): x, y = int(m[1]), int(m[2]); return ('PT', F(x), F(-y)) if m[3] == 'x' else ('PT', F(-x), F(y))
@solver(r'^Reflect the point \((-?\d+), (-?\d+)\) in the line ([xy]) = (-?\d+)\.')
def _(m, q): x, y, k = int(m[1]), int(m[2]), int(m[4]); return ('PT', F(x), F(2 * k - y)) if m[3] == 'y' else ('PT', F(2 * k - x), F(y))
@solver(r'^a = \((-?\d+), (-?\d+)\) and b = \((-?\d+), (-?\d+)\) as column vectors .* Work out (-?\d*)a ([+\-−]) (\d*)b,')
def _(m, q):
    a = (int(m[1]), int(m[2])); b = (int(m[3]), int(m[4])); p = int(m[5] or 1) if m[5] != '-' else -1; s = (1 if m[6] == '+' else -1) * int(m[7] or 1)
    return ('PT', F(p * a[0] + s * b[0]), F(p * a[1] + s * b[1]))
@solver(r'^What number is (\d+) (more|less) than (\d+)\?$')
def _(m, q): return F(int(m[3]) + (1 if m[2] == 'more' else -1) * int(m[1]))
@solver(r'^What number is one (more|less) than (\d+)\?$')
def _(m, q): return F(int(m[2]) + (1 if m[1] == 'more' else -1))
@solver(r'^What number is written in Roman numerals as ([IVXLCDM]+)\?$')
def _(m, q):
    V = dict(I=1, V=5, X=10, L=50, C=100, D=500, M=1000); s = m[1]; t = 0
    for i, c in enumerate(s): t += -V[c] if i + 1 < len(s) and V[s[i + 1]] > V[c] else V[c]
    return F(t)
@solver(r'^True or false: (-?\d+) ([<>=]) (-?\d+) and (-?\d+) ([<>=]) (-?\d+)$')
def _(m, q):
    c = lambda a, o, b: {'<': a < b, '>': a > b, '=': a == b}[o]
    return ('STR', 'True' if c(int(m[1]), m[2], int(m[3])) and c(int(m[4]), m[5], int(m[6])) else 'False')
@solver(r'^Write the number ([a-z\- ]+) in digits\.$')
def _(m, q):
    W = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); T = {'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90}
    tot = cur = 0
    for w in re.split(r'[\s\-]+', m[1]):
        if w in W: cur += W.index(w)
        elif w in T: cur += T[w]
        elif w == 'hundred': cur *= 100
        elif w == 'thousand': tot += cur * 1000; cur = 0
        elif w == 'and': pass
        else: return None
    return F(tot + cur)
@solver(r'^One of (\d+) and (\d+) is a prime number')
def _(m, q):
    pr = lambda n: n > 1 and all(n % d for d in range(2, math.isqrt(n) + 1)); a, b = int(m[1]), int(m[2])
    return F(a) if pr(a) and not pr(b) else F(b) if pr(b) and not pr(a) else 'BAD'
@solver(r'^Write (\d+) and (\d+)/(\d+) as a decimal\.$')
def _(m, q): return int(m[1]) + F(int(m[2]), int(m[3]))
@solver(r'^Use (\d+) × (\d+) \+ (\d+) × (\d+) to work out (\d+) × (\d+)\.$')
def _(m, q): return F(int(m[5]) * int(m[6])) if int(m[1]) + int(m[3]) == int(m[5]) and m[2] == m[4] == m[6] else 'BAD'
@solver(r'^(\d+) \+ \1(?: \+ \1)* is (\d+) groups of \1\. Work out (\d+) × (\d+)\.$')
def _(m, q): return F(int(m[3]) * int(m[4]))
@solver(r'^A rope is (\d+) m long\. A model .* scaled down to 1/(\d+) of the length\.')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver(r'^A map has a scale of 1 : (\d+)\. Two towns are (\d+(?:\.\d+)?) cm apart on the map\. How far apart are they in real life, in (kilometres|metres)\?$')
def _(m, q): return F(m[2]) * int(m[1]) / (100000 if m[3] == 'kilometres' else 100)
@solver(r'^A rectangle has an area of (\d+) cm² and one side (\d+) cm long\.')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver(r'^A rectangle is (\d+) cm by (\d+) cm\. Another rectangle has the same area and is (\d+) cm long\. What is the perimeter of the second rectangle\?$')
def _(m, q): a = int(m[1]) * int(m[2]); w = F(a, int(m[3])); return 2 * (w + int(m[3]))
@solver(r'^An L-shape is made by cutting a (\d+) cm by (\d+) cm rectangle from one corner of a (\d+) cm by (\d+) cm rectangle\.')
def _(m, q):
    a, b, c, d = map(int, m.groups()); return F(2 * (c + d)) if (a < c and b < d) or (a < d and b < c) else 'BAD'
@solver(r'^1 (pint|gallon|inch|foot|pound|ounce|mile) is about ([\d.]+) (\w+)\. About how many \3 is (\d+) \1s?\?$')
def _(m, q): return F(m[2]) * int(m[4])
@solver(r'^5 miles is about 8 km\. About how many km is (\d+) miles\?$')
def _(m, q): return F(int(m[1]) * 8, 5)
@solver(r'^(\d+) sweets are shared equally between (\d+) children')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver(r'^In an isosceles triangle the two equal angles are each (\d+)°')
def _(m, q): return F(180 - 2 * int(m[1]))
@solver(r'^In an isosceles triangle the angle between the two equal sides is (\d+)°')
def _(m, q): return F(180 - int(m[1]), 2)
@solver(r'^A straight line crosses two parallel lines\. One angle it makes is (\d+)°\. What is the size of the angle (alternate|corresponding|co-interior|vertically opposite) to it\?$')
def _(m, q): return F(180 - int(m[1])) if m[2] == 'co-interior' else F(int(m[1]))
@solver(r'^An angle measures (\d+)°\. Is it acute, right, obtuse or reflex\?$')
def _(m, q): a = int(m[1]); return ('STR', 'acute' if a < 90 else 'right' if a == 90 else 'obtuse' if a < 180 else 'reflex' if a < 360 and a != 180 else 'BAD')
@solver(r'^Write √(\d+) in the form k√(\d+), where k is a whole number\.$')
def _(m, q):
    n, r = int(m[1]), int(m[2]); k2 = F(n, r); k = math.isqrt(int(k2)) if k2.denominator == 1 else None
    return ('STR', f'{k}√{r}') if k and k * k == k2 else 'BAD'
@solver(r'^Today is (\w+)\. What day will it be (\d+) days? from now\?$')
def _(m, q):
    D = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(); return ('STR', D[(D.index(m[1]) + int(m[2])) % 7])
@solver(r'^It is (\w+)\. Which month will it be in (\d+) months?\?$')
def _(m, q):
    M = 'January February March April May June July August September October November December'.split(); return ('STR', M[(M.index(m[1]) + int(m[2])) % 12])
@solver(r'^Write (\d+):(\d\d) (am|pm) as a 24-hour clock time\.$')
def _(m, q):
    h = int(m[1]) % 12 + (12 if m[3] == 'pm' else 0); return ('STR', f'{h:02d}:{m[2]}')
@solver(r'^A (?:toy|sweet|pen|book|.+?) costs (\d+)p\. (\w+) pays with a £(\d+) coin\.')
def _(m, q): return F(int(m[3]) * 100 - int(m[1])) if int(m[3]) * 100 > int(m[1]) else 'BAD'
@solver(r'^A .+ costs £(\d+\.\d\d)\. (\w+) pays with a £(\d+) note\.')
def _(m, q): v = F(m[3]) - F(m[1]); return v if v > 0 else 'BAD'
@solver(r'^A (\w+) costs £(\d+\.\d\d) and a (\w+) costs £(\d+\.\d\d)\. What is the total cost\?$')
def _(m, q): return F(m[2]) + F(m[4])
@solver(r'^How many (\d+)p coins make (\d+)p\?$')
def _(m, q): v = F(int(m[2]), int(m[1])); return v if v.denominator == 1 else 'BAD'
@solver(r'^What is the total value of (.+)\? Give your answer in pence\.$')
def _(m, q):
    t = 0
    for p in re.findall(r'(£\d+|\d+p) coin', m[1]): t += int(p[1:]) * 100 if p[0] == '£' else int(p[:-1])
    return F(t)
@solver(r'^Tickets cost £(\d+) each\. A family buys (\d+) tickets and also pays £(\d+) for parking\.')
def _(m, q): return F(int(m[1]) * int(m[2]) + int(m[3]))
@solver(r'^A café offers (\d+) starters, (\d+) main courses and (\d+) desserts\.')
def _(m, q): return F(int(m[1]) * int(m[2]) * int(m[3]))
@solver(r'^Sort these numbers into odd and even: ([\d, ]+)\. How many of them are (odd|even)\?$')
def _(m, q): v = [int(x) for x in re.findall(r'\d+', m[1])]; return F(sum(1 for x in v if (x % 2 == 1) == (m[2] == 'odd')))
@solver(r'^A robot turns (\d+) right angles? (clockwise|anticlockwise), then (\d+) more\.')
def _(m, q): return F(90 * (int(m[1]) + int(m[3])))
@solver(r'^A robot faces (north|south|east|west)\. It makes (\d+) (quarter|half) turns? (clockwise|anticlockwise)\.')
def _(m, q):
    C = ['north', 'east', 'south', 'west']; k = int(m[2]) * (1 if m[3] == 'quarter' else 2) * (1 if m[4] == 'clockwise' else -1); return ('STR', C[(C.index(m[1]) + k) % 4])
@solver(r'^A pattern repeats: ([a-z, ]+), … What is (?:shape|item) number (\d+) in the pattern\?$')
def _(m, q):
    v = [x.strip() for x in m[1].split(',') if x.strip()]
    for L in range(1, len(v) + 1):
        if all(v[i] == v[i % L] for i in range(len(v))): return ('STR', v[(int(m[2]) - 1) % L])
@solver(r'^In a pictogram one picture stands for (\d+) (\w+)\. The row for .+ has (\d+)( and a half)? pictures?\.')
def _(m, q): return F(int(m[1])) * (int(m[3]) + (F(1, 2) if m[4] else 0))
@solver(r'^A chart shows how many (\w+): ([a-z]+ \d+(?:, [a-z]+ \d+)*)\. How many \1 are there altogether\?$')
def _(m, q): return F(sum(int(x) for x in re.findall(r'\d+', m[2])))
@solver(r'^A line graph shows the temperature: (-?\d+) °C at .+ and (-?\d+) °C at .+\. By how many degrees did the temperature (rise|fall)\?$')
def _(m, q): return F(abs(int(m[2]) - int(m[1])))
@solver(r'^(\w+) has (\d+) (\w+)\. (?:She|He|They) (?:is|are) given (\d+) more\.')
def _(m, q): return F(int(m[2]) + int(m[4]))
@solver(r'^A shop has (\d+) (\w+)\. It gets a delivery of (\d+) more and then sells (\d+)\.')
def _(m, q): return F(int(m[1]) + int(m[3]) - int(m[4]))
@solver(r'^A measuring jug has marks every (\d+) ml, starting at (\d+) ml\. The reading is (\d+) marks above')
def _(m, q): return F(int(m[2]) + int(m[1]) * int(m[3]))
@solver(r'^(\w+) ran a race in (\d+) seconds and (\w+) ran it in (\d+) seconds\. How long did the (slower|faster) runner take')
def _(m, q): a, b = int(m[2]), int(m[4]); return F(max(a, b) if m[5] == 'slower' else min(a, b)) if a != b else 'BAD'
@solver(r'^On a clock face the hour hand is (just past|pointing at|exactly on) the (\d+) and the minute hand points to the (\d+)\.')
def _(m, q):
    mm = int(m[3]) % 12 * 5; return ('STR', f'{int(m[2])}:{mm:02d}')
@solver(r'^How many (edges|faces|vertices) do (\d+) ([\w\- ]+?) have altogether\?$')
def _(m, q):
    S = {'cube': (12, 6, 8), 'cubes': (12, 6, 8), 'cuboid': (12, 6, 8), 'cuboids': (12, 6, 8), 'square-based pyramids': (8, 5, 5), 'triangular prisms': (9, 5, 6), 'tetrahedra': (6, 4, 4), 'triangular-based pyramids': (6, 4, 4), 'pentagonal prisms': (15, 7, 10), 'hexagonal prisms': (18, 8, 12)}
    s = S.get(m[3])
    if not s: return None
    return F(int(m[2]) * s[['edges', 'faces', 'vertices'].index(m[1])])
@solver(r'^How many (sides|vertices \(corners\)|vertices|corners) do (\d+) (\w+) have altogether\?$')
def _(m, q):
    N = {'triangles': 3, 'squares': 4, 'rectangles': 4, 'quadrilaterals': 4, 'pentagons': 5, 'hexagons': 6, 'heptagons': 7, 'octagons': 8, 'nonagons': 9, 'decagons': 10}
    return F(int(m[2]) * N[m[3]]) if m[3] in N else None
@solver(r'^Hours of revision and test marks .* are (.+)\. Plotted on a scatter graph')
def _(m, q):
    p = [(int(a), int(b)) for a, b in re.findall(r'\((\d+), (\d+)\)', m[1])]
    inc = all(p[i + 1][1] > p[i][1] for i in range(len(p) - 1)); dec = all(p[i + 1][1] < p[i][1] for i in range(len(p) - 1))
    return ('STR', 'positive' if inc else 'negative' if dec else None)
@solver(r'^(\w+) and (\w+) \(as fractions\)')
def _(m, q): return None
@solver(r'^Make x the subject of y = (-?\d*)x ([+\-−]) (\d+)$')
def _(m, q): return ('SUBJ', int(m[1] or 1), (1 if m[2] == '+' else -1) * int(m[3]))
@solver(r'^Is (.+) an expression, an equation or an inequality\?$')
def _(m, q): s = m[1]; return ('STR', 'inequality' if re.search(r'[<>≤≥]', s) else 'equation' if '=' in s else 'expression')
@solver(r'^In triangles ABC and PQR, (.+)\. Which condition shows they are congruent')
def _(m, q):
    s = m[1]
    if '90°' in s and 'hypotenuse' in s: return ('STR', 'RHS')
    nsides = len(re.findall(r'[A-Z]{2} = [A-Z]{2}', s)); nang = len(re.findall(r'angle [A-Z] = angle [A-Z]', s))
    return ('STR', {(3, 0): 'SSS', (2, 1): 'SAS', (1, 2): 'ASA'}.get((nsides, nang)))
@solver(r'^Write (\d+(?:\.\d+)?)([a-z]) with its coefficient as a fraction')
def _(m, q): return F(m[1])
@solver(r'^Simplify ([a-z])(\d+) ([×÷]) \1(\d+)$')
def _(m, q): return ('ALG', m[1] + '^' + str(int(m[2]) + int(m[4]) if m[3] == '×' else int(m[2]) - int(m[4])))
@solver(r'^What is the next term: (-?\d+), (-?\d+), (-?\d+), (-?\d+), …\?$')
def _(m, q): a, b, c, d = map(int, m.groups()); return F(d + (d - c)) if b - a == c - b == d - c else 'BAD'
@solver(r'^(\d+(?:\.\d+)?) = \?/(\d+)\. What number is \?\?$')
def _(m, q): return F(m[1]) * int(m[2])
@solver(r'^A circle has a (diameter|radius) of (\d+) cm\. Work out its (area|circumference)\. Give your answer to 1 decimal place\.$')
def _(m, q):
    r = int(m[2]) / (2 if m[1] == 'diameter' else 1); return rd(math.pi * r * r if m[3] == 'area' else 2 * math.pi * r, 1)


@solver_first(r'^In a right-angled triangle, the hypotenuse is (\d+) cm and the side opposite angle x is (\d+) cm\..*1 decimal place')
def _(m, q):
    h, o = int(m[1]), int(m[2]); return rd(math.degrees(math.asin(o / h)), 1) if o < h else 'BAD'
@solver_first(r'^Work out the missing number: (\d+(?:\.\d+)?) (\?|\d+) = (\?|\d+(?:\.\d+)?)$')
def _(m, q):
    # a power: the <sup> is the exponent (read from the html)
    h = q['html']
    mm = re.search(r'(\d+(?:\.\d+)?)<sup>(\?|\d+)</sup> = (\?|\d+(?:\.\d+)?)', h)
    if not mm: return None
    b, e, r = mm[1], mm[2], mm[3]
    if r == '?': return F(b) ** int(e)
    if e == '?':
        k = 0; v = F(1)
        while v != F(r) and k < 40: v *= F(b); k += 1
        return F(k) if v == F(r) else 'BAD'
@solver_first(r'^(?:Work out the missing number: )?\? (\d+) = (\d+)$')
def _(m, q):
    mm = re.search(r'\?<sup>(\d+)</sup> = (\d+)', q['html'])
    if not mm: return None
    e, r = int(mm[1]), int(mm[2]); b = round(r ** (1 / e)); return F(b) if b ** e == r else 'BAD'
@solver_first(r'^In the number ([\d.]+), what is the value of the digit (\d) in the (units|ones) place\?$')
def _(m, q): ip = m[1].partition('.')[0]; return F(int(ip[-1])) if ip[-1] == m[2] else 'BAD'
@solver_first(r'^An? ([\w ]+?) has marks every (\d+) (°C|\w+), starting at (\d+) \3\. The reading is (\d+) marks? above')
def _(m, q): return F(int(m[4]) + int(m[2]) * int(m[5]))
@solver_first(r'^How many (edges|faces|vertices) does 1 ([\w\- ]+?) have\?$')
def _(m, q):
    S = {'cube': (12, 6, 8), 'cuboid': (12, 6, 8), 'square-based pyramid': (8, 5, 5), 'triangular prism': (9, 5, 6), 'tetrahedron': (6, 4, 4), 'pentagonal prism': (15, 7, 10), 'hexagonal prism': (18, 8, 12)}
    s = S.get(m[2]); return F(s[['edges', 'faces', 'vertices'].index(m[1])]) if s else None
@solver_first(r'^The point on the graph of y = (\d+)/x with x = (-?\d+) has what y-coordinate\?$')
def _(m, q): return F(int(m[1]), int(m[2]))
@solver_first(r'^Start at (-?\d+) and take (\d+) steps? on\. Which number do you reach\?$')
def _(m, q): return F(int(m[1]) + int(m[2]))
@solver_first(r'^(-?\d+) comes next after which number\?$')
def _(m, q): return F(int(m[1]) - 1)
@solver_first(r'^You start at a number and take (\d+) steps? on\. You reach (-?\d+)\.')
def _(m, q): return F(int(m[2]) - int(m[1]))
@solver_first(r'^Start at 0 and add (\d+), (\d+) times\.')
def _(m, q): return F(int(m[1]) * int(m[2]))
@solver_first(r'^Start at 0 and add the same number (\d+) times\. You reach (\d+)\.')
def _(m, q): return F(int(m[2]), int(m[1]))
@solver_first(r'^Start at 1 and multiply by (\d+), (\d+) times\.')
def _(m, q): return F(int(m[1]) ** int(m[2]))
@solver_first(r'^Is (-?\d+) less than, equal to or more than (-?\d+)\?$')
def _(m, q): a, b = int(m[1]), int(m[2]); return ('STR', 'less than' if a < b else 'equal to' if a == b else 'more than')
@solver_first(r'^Which sign goes in the gap: (-?\d+) \? (-?\d+)')
def _(m, q): a, b = int(m[1]), int(m[2]); return ('STR', '<' if a < b else '=' if a == b else '>')
@solver_first(r'^How many dots are there\? ([● ]+)$')
def _(m, q): return F(m[1].count('●'))
@solver_first(r'^Simplify ((?:\d*x(?: \+ )?)+)\.?$')
def _(m, q): return ('ALG', str(sum(int(t[:-1] or 1) for t in re.findall(r'\d*x', m[1]))) + 'x')

# ---------- science formulae (own table: quantity -> relation) ----------
# each relation: list of (name, exponent) whose product is constant 1 with a coefficient: out = coef * prod(in^e)
REL = [
    ({'potential difference': 1}, {'current': 1, 'resistance': 1}, 1),
    ({'distance travelled': 1}, {'speed': 1, 'time': 1}, 1),
    ({'density': 1}, {'mass': 1, 'volume': -1}, 1),
    ({'charge flow': 1}, {'current': 1, 'time': 1}, 1),
    ({'kinetic energy': 1}, {'mass': 1, 'speed': 2}, F(1, 2)),
    ({'potential energy': 1}, {'mass': 1, 'height': 1, 'gravity constant': 1}, 1),
    ({'gravitational potential energy': 1}, {'mass': 1, 'height': 1, 'gravitational field strength': 1}, 1),
    ({'work done': 1}, {'force': 1, 'distance': 1}, 1),
    ({'force on a conductor carrying a current': 1}, {'magnetic flux density': 1, 'current': 1, 'length': 1}, 1),
    ({'energy transferred': 1}, {'power': 1, 'time': 1}, 1),
    ({'gravity force': 1}, {'mass': 1, 'gravity constant': 1}, 1),
    ({'weight': 1}, {'mass': 1, 'gravitational field strength': 1}, 1),
    ({'force exerted by a spring': 1}, {'extension': 1, 'spring constant': 1}, 1),
    ({'energy transferred in stretching': 1}, {'spring constant': 1, 'extension': 2}, F(1, 2)),
    ({'moment of a force': 1}, {'force': 1, 'distance': 1}, 1),
    ({'moment': 1}, {'force': 1, 'distance': 1}, 1),
    ({'force': 1}, {'mass': 1, 'acceleration': 1}, 1),
    ({'momentum': 1}, {'mass': 1, 'velocity': 1}, 1),
    ({'acceleration': 1}, {'change in velocity': 1, 'time': -1}, 1),
    ({'pressure': 1}, {'force normal to a surface': 1, 'area of that surface': -1}, 1),
    ({'pressure': 1}, {'force': 1, 'area': -1}, 1),
    ({'pressure due to a column of liquid': 1}, {'height of column': 1, 'density of liquid': 1, 'gravity constant': 1}, 1),
    ({'power': 1}, {'potential difference': 1, 'current': 1}, 1),
    ({'power': 1}, {'current': 2, 'resistance': 1}, 1),
    ({'power': 1}, {'energy': 1, 'time': -1}, 1),
    ({'potential difference across primary coil': 1, 'current in primary coil': 1}, {'potential difference across secondary coil': 1, 'current in secondary coil': 1}, 1),
    ({'acceleration': 1}, {'speed': 1, 'time': -1}, 1),
    ({'body mass index': 1}, {'mass': 1, 'height': -2}, 1),
    ({'cardiac output': 1}, {'stroke volume': 1, 'rate': 1}, 1),
    ({'concentration': 1}, {'mass': 1, 'volume of solution': -1}, 1),
    ({'current': 1}, {'charge': 1, 'time': -1}, 1),
    ({'speed': 1}, {'distance': 1, 'time': -1}, 1),
    ({'wave speed': 1}, {'frequency': 1, 'wavelength': 1}, 1),
    ({'force': 1}, {'spring constant': 1, 'extension': 1}, 1),
    ({'gravitational field strength': 1}, {'weight': 1, 'mass': -1}, 1),
    ({'concentration': 1}, {'number of moles': 1, 'volume': -1}, 1),
    ({'rate of reaction': 1}, {'volume': 1, 'time': -1}, 1),
    ({'current': 1}, {'potential difference': 1, 'resistance': -1}, 1),
    ({'number of moles': 1}, {'mass': 1, 'relative formula mass': -1}, 1),
    ({'magnification': 1}, {'image size': 1, 'real size': -1}, 1),
    ({'energy': 1}, {'power': 1, 'time': 1}, 1),
    ({'efficiency': 1}, {'useful energy': 1, 'total energy': -1}, 100),
    ({'efficiency': 1}, {'useful power': 1, 'total power': -1}, 100),
    ({'efficiency of biomass transfer': 1}, {'biomass passed on': 1, 'biomass': -1}, 100),
    ({'atom economy': 1}, {'product formula mass': 1, 'reactant formula mass': -1}, 100),
    ({'percentage yield': 1}, {'actual yield': 1, 'theoretical yield': -1}, 100),
    ({'distance': 1}, {'speed': 1, 'time': 1}, F(1, 2)),   # echo
    ({'distance': 1}, {'speed': 1, 'time': 1}, F(1, 2)),   # from rest: d = v t / 2
    ({'energy': 1}, {'charge': 1, 'potential difference': 1}, 1),
    ({'energy transferred': 1}, {'charge flow': 1, 'potential difference': 1}, 1),
    ({'thermal energy': 1}, {'mass': 1, 'specific heat capacity': 1, 'temperature change': 1}, 1),
    ({'period': 1}, {'frequency': -1}, 1),
]
def sci_solve(t):
    m = re.match(r'^(?:(.+?): )?(?:the|The) (.+)\. Calculate the (.+?)(?: in ([^ ]+(?: m/s| m)?)| as a percentage)?\.$', t)
    if not m: return None
    ctx = (m[1] or '').lower(); want = m[3]
    given = {}
    for part in re.split(r', | and (?=the )', m[2]):
        part = re.sub(r'^the ', '', part)
        g = re.match(r'(.+?) is (-?[\d.]+)\s*(%|.*)$', part)
        if not g: return None
        given[g[1]] = F(g[2])
    if 'halving' in ctx:
        names = {'starting count rate', 'count rate', 'half-life', 'time'}
        if want == 'count rate': return given['starting count rate'] / F(2) ** (given['time'] / given['half-life'])
        if want == 'starting count rate': return given['count rate'] * F(2) ** (given['time'] / given['half-life'])
        n = math.log2(given['starting count rate'] / given['count rate'])
        if want == 'half-life': return given['time'] / F(n).limit_denominator(1000)
        if want == 'time': return given['half-life'] * F(n).limit_denominator(1000)
    if 'speeding up steadily' in ctx and 'rest' not in ctx:
        u, v, tt, a = (given.get(k) for k in ('initial speed', 'final speed', 'time', 'acceleration'))
        return {'acceleration': lambda: (v - u) / tt, 'initial speed': lambda: v - a * tt, 'final speed': lambda: u + a * tt, 'time': lambda: (v - u) / a}[want]()
    if 'reacting 1:1' in ctx:
        c2, v2, v, c = (given.get(k) for k in ('concentration of the other solution', 'volume of the other solution', 'volume', 'concentration'))
        return {'concentration': lambda: c2 * v2 / v, 'concentration of the other solution': lambda: c * v / v2, 'volume of the other solution': lambda: c * v / c2, 'volume': lambda: c2 * v2 / c}[want]()
    if 'counting in samples' in ctx:
        s, n, A, N = (given.get(k) for k in ('number of 1 m² samples', 'number counted', 'area', 'number'))
        return {'number': lambda: n / s * A, 'number of 1 m² samples': lambda: n * A / N, 'number counted': lambda: N * s / A, 'area': lambda: N * s / n}[want]()
    echo = 'echo' in ctx
    rest = 'from rest' in ctx
    for lhs, rhs, k in REL:
        if (echo or rest) != (k == F(1, 2) and set(rhs) == {'speed', 'time'}): continue
        allv = dict(lhs); allv.update({a: -e for a, e in rhs.items()})
        if want not in allv or set(given) | {want} != set(allv): continue
        # lhs prod = k * rhs prod  ->  prod over allv of x^e = k
        e = allv[want]; rest_p = F(1); flt = False
        for nme, ex in allv.items():
            if nme == want: continue
            rest_p *= given[nme] ** ex
        v = (F(k) / rest_p)
        if abs(e) == 1: return v ** e
        if e in (2, -2):
            x = v ** F(1, 1) if False else v
            x = x if e > 0 else 1 / x
            r = F(math.isqrt(x.numerator), math.isqrt(x.denominator))
            return r if r * r == x else F(math.sqrt(x))
    return None


SI = {'force': 'N', 'pressure': 'Pa', 'potential difference': 'V', 'time': 's', 'current': 'A', 'resistance': 'Ω', 'power': 'W', 'mass': 'kg', 'acceleration': 'm/s²',
      'magnetic flux density': 'T', 'frequency': 'Hz', 'volume': 'm³', 'extension': 'm', 'distance': 'm', 'length': 'm', 'height': 'm', 'wavelength': 'm', 'speed': 'm/s', 'velocity': 'm/s',
      'energy': 'J', 'work done': 'J', 'charge': 'C', 'charge flow': 'C', 'density': 'kg/m³', 'momentum': 'kg m/s', 'spring constant': 'N/m', 'moment': 'N m', 'temperature': 'K', 'area': 'm²',
      'gravitational field strength': 'N/kg', 'specific heat capacity': 'J/kg °C', 'specific latent heat': 'J/kg', 'period': 's', 'weight': 'N'}
def unit_of(name):
    n = name.lower()
    for pre in ('change in ', 'average '): n = n[len(pre):] if n.startswith(pre) else n
    if n in SI: return SI[n]
    for k in sorted(SI, key=len, reverse=True):
        if n.startswith(k + ' '): return SI[k]
    for k in sorted(SI, key=len, reverse=True):
        if n.endswith(' ' + k): return SI[k]
    if 'energy' in n: return 'J'
    if 'potential difference' in n: return 'V'
    if n.startswith('current'): return 'A'
    if 'force' in n: return 'N'
    if 'pressure' in n: return 'Pa'
    if 'density' in n: return 'kg/m³'
    return None
def fact_check(q, t, a0):
    m = re.match(r'^What is the SI unit of (.+)\?$', t)
    if m:
        u = unit_of(m[1]); return ('unsolved', None) if u is None else (('ok', None) if u in alts(q) else ('wrong', u))
    m = re.match(r'^Is (.+) an acid or an alkali\?$', t)
    if m:
        n = m[1].lower(); w = 'acid' if re.search(r'\bacid\b', n) else 'alkali' if re.search(r'hydroxide|ammonia', n) else None
        return ('unsolved', None) if w is None else (('ok', None) if a0 == w else ('wrong', w))
    m = re.match(r'^In a food chain, (.+) → (.+)\. Which is the consumer that eats the other: (.+) or (.+)\?$', t)
    if m:
        return ('ok', None) if a0 == m[2] and {m[3], m[4]} == {m[1], m[2]} and q.get('wrong') == m[1] else ('wrong', m[2])
    m = re.match(r'^Which group of animals is the (.+) in: (.+)\?$', t)
    if m:
        opts = [o.strip() for o in m[2].split(',')]
        ok = any(norm(a) in [norm(o) for o in opts] for a in alts(q)) and q.get('wrong') not in alts(q)
        return ('ok', None) if ok else ('fault-question', 'the answer is not among the options ' + m[2])
    m = re.match(r'^Which is a habitat of', t)
    if m: return ('fault-question', 'a two-choice habitat question (sources never list every habitat)')
    m = re.match(r'^What is the chemical formula of (.+)\?$', t)
    if m:
        if re.search(r'\([ivx]+\)', m[1]): return ('fault-question', 'a Roman numeral in lower case: ' + m[1])
        return formula_check(m[1], a0)
    m = re.match(r'^What type of reaction is this\? (.+)$', t)
    if m:
        lhs = [x.strip() for x in m[1].split('→')[0].split('+')]; A = [norm(a) for a in alts(q)]
        if lhs == ['Magnesium', 'Oxygen'] or lhs == ['Sulfur', 'Oxygen']:
            return ('ok', None) if 'oxidation' in A and 'combustion' in A else ('fault-question', 'both oxidation and combustion are right, accepted ' + '/'.join(A))
        if len(lhs) == 1 and 'hydrogencarbonate' in lhs[0].lower():
            return ('ok', None) if 'thermal decomposition' in A else ('fault-question', 'a hydrogencarbonate breaking down on heating: thermal decomposition not accepted')
        return ('unsolved', None)
    return ('unsolved', None)
ION = {'chloride': ('Cl', -1), 'bromide': ('Br', -1), 'iodide': ('I', -1), 'fluoride': ('F', -1), 'oxide': ('O', -2), 'sulfide': ('S', -2), 'hydroxide': ('OH', -1),
       'sulfate': ('SO4', -2), 'carbonate': ('CO3', -2), 'nitrate': ('NO3', -1), 'hydrogencarbonate': ('HCO3', -1), 'phosphate': ('PO4', -3)}
CAT = {'lithium': ('Li', 1), 'sodium': ('Na', 1), 'potassium': ('K', 1), 'silver': ('Ag', 1), 'ammonium': ('NH4', 1), 'magnesium': ('Mg', 2), 'calcium': ('Ca', 2), 'barium': ('Ba', 2),
       'zinc': ('Zn', 2), 'aluminium': ('Al', 3), 'hydrogen': ('H', 1), 'strontium': ('Sr', 2), 'lead': ('Pb', 2)}
ROMAN = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6}
SYM = dict(copper='Cu', iron='Fe', manganese='Mn', lead='Pb', chromium='Cr', cobalt='Co', nickel='Ni', tin='Sn')
def formula_check(name, a0):
    m = re.fullmatch(r'(\w+)(?:\(([IV]+)\))? (\w+)', name.strip())
    if not m: return ('unsolved', None)
    c, r, a = m[1].lower(), m[2], m[3].lower()
    if a not in ION: return ('unsolved', None)
    if r and c in SYM: cs, cq = SYM[c], ROMAN[r]
    elif c in CAT and not r: cs, cq = CAT[c]
    else: return ('unsolved', None)
    an, aq = ION[a]; aq = -aq; g = math.gcd(cq, aq); nc, na = aq // g, cq // g
    def part(sym, n): return sym if n == 1 else ('(' + sym + ')' + str(n) if len(re.findall(r'[A-Z]', sym)) > 1 else sym + str(n))
    want = part(cs, nc) + part(an, na)
    if cs == 'H' and a == 'sulfide': want = 'H2S'
    return ('ok', None) if a0.replace(' ', '') == want else ('wrong', want)

def check(q):
    t = text(q)
    k = keynum(q)
    a0 = alts(q)[0] if alts(q) else ''
    if q['id'].startswith('Q-GEN-eq-') or q['id'].startswith('Q-GEN-WEB-SC-scw'):
        v = sci_solve(t)
        if v is None: return ('unsolved', None)
        return verdict(v, k, q)
    if q['id'].startswith('Q-GEN-fx-el-'):
        return el_check(q, t, a0)
    if q['id'].startswith('Q-GEN-fx-'):
        return fact_check(q, t, a0)
    for rx, fn in FIRST + SOLVERS:
        m = rx.search(t)
        if m:
            try: v = fn(m, q)
            except Exception as e: return ('error', repr(e))
            if v is None: continue
            return verdict(v, k, q)
    return ('unsolved', None)

def el_check(q, t, a0):
    m = re.search(r'atomic number of ([A-Z][a-z]+)\?', t)
    if m: z = zof(m[1]); return ('ok', None) if z and k_eq(F(z), q) else ('wrong', z)
    m = re.search(r'An atom of ([A-Z][a-z]+) has atomic number (\d+) and mass number (\d+)\. How many neutrons', t)
    if m:
        z = zof(m[1]); bad = z != int(m[2])
        return ('wrong', 'Z mismatch') if bad else (('ok', None) if k_eq(F(int(m[3]) - z), q) else ('wrong', int(m[3]) - z))
    m = re.search(r'chemical symbol for ([A-Z][a-z]+)\?', t)
    if m: z = zof(m[1]); return ('ok', None) if z and a0 == EL[z - 1] else ('wrong', EL[z - 1] if z else '?')
    m = re.search(r'Which element has the chemical symbol ([A-Z][a-z]?)\?', t)
    if m: z = EL.index(m[1]) + 1; return ('ok', None) if zof(a0) == z else ('wrong', NAMES[z - 1])
    m = re.search(r'Which group of the periodic table is ([A-Z][a-z]+) in\?', t)
    if m:
        g = group(zof(m[1])); return ('unsolved', None) if g is None else (('ok', None) if a0 == str(g) else ('wrong', g))
    m = re.search(r'Is ([A-Z][a-z]+) a metal or a non-metal\?', t)
    if m:
        s = EL[zof(m[1]) - 1]
        if s in METALLOID: return ('fault-ambiguous', s + ' is a metalloid')
        w = 'non-metal' if s in NONMETAL else 'metal'; return ('ok', None) if a0 == w else ('wrong', w)
    m = re.search(r'Is ([A-Z][a-z]+) a solid, a liquid or a gas at room temperature\?', t)
    if m:
        s = EL[zof(m[1]) - 1]; w = 'gas' if s in GASES else 'liquid' if s in LIQ else 'solid'
        if zof(m[1]) > 99: return ('fault-ambiguous', s + ' state unknown')
        return ('ok', None) if a0 == w else ('wrong', w)
    return ('unsolved', None)

def k_eq(v, q):
    k = keynum(q); return k is not None and k == v

def verdict(v, k, q):
    a0 = alts(q)[0] if alts(q) else ''
    if v == 'BAD': return ('fault-question', 'question data inconsistent')
    if isinstance(v, tuple):
        tag = v[0]
        if tag == 'STR': return ('ok', None) if v[1] is not None and norm(a0) == norm(v[1]) or any(norm(a) == norm(v[1]) for a in alts(q)) else ('wrong', v[1])
        if tag == 'PT':
            p = nums(a0); return ('ok', None) if len(p) == 2 and p[0] == v[1] and p[1] == v[2] else ('wrong', '(%s, %s)' % (v[1], v[2]))
        if tag == 'XY':
            p = nums(a0); return ('ok', None) if len(p) == 2 and p[0] == v[1] and p[1] == v[2] else ('wrong', 'x=%s,y=%s' % (v[1], v[2]))
        if tag == 'LIST':
            p = nums(a0); return ('ok', None) if p == v[1] else ('wrong', v[1])
        if tag == 'PI':
            p = nums(a0.replace('π', ''))
            want = v[1]
            got = F(a0.split('π')[0].strip() or 1) if 'π' in a0 and re.fullmatch(r'\s*[\d/]*\s*', a0.split('π')[0]) else (p[0] if p else None)
            return ('ok', None) if got == want else ('wrong', str(want) + 'π')
        if tag == 'NTH':
            s = a0.replace(' ', '').replace('−', '-'); m = re.fullmatch(r'(-?\d*)n([+-]\d+)?', s)
            if not m: return ('wrong', v)
            a = int(m[1]) if m[1] not in ('', '-') else (-1 if m[1] == '-' else 1); b = int(m[2] or 0)
            return ('ok', None) if (a, b) == (v[1], v[2]) else ('wrong', v)
        if tag == 'ALG': return ('ok', None) if a0.replace(' ', '') == v[1] else ('wrong', v[1])
        if tag == 'STD':
            m = re.match(r'([\d.]+) × 10\^(-?\d+)', a0); return ('ok', None) if m and F(m[1]) * F(10) ** int(m[2]) == v[1] and 1 <= F(m[1]) < 10 else ('wrong', v[1])
        if tag == 'INEQ':
            return ('ok', None) if re.sub(r'\s', '', H.unescape(a0)) == '%s%s%s' % (v[1], v[3], v[2]) else ('wrong', v)
        if tag == 'SUBJ':
            # check answer is algebraically x = (y - b)/a by evaluating at y=7 (own parser)
            s = H.unescape(a0).replace('−', '-').replace(' ', '')
            m = re.fullmatch(r'x=(.+)', s)
            if not m: return ('wrong', v)
            try: got = eval(re.sub(r'(\d)y', r'\1*y', m[1]).replace('y', '(F(7))'), {'F': F})
            except Exception: return ('wrong', v)
            return ('ok', None) if F(got) == (F(7) - v[2]) / v[1] else ('wrong', v)
        return ('unsolved', None)
    if k is None: return ('wrong', v)
    v = F(v) if not isinstance(v, F) else v
    if v == k: return ('ok', None)
    if abs(float(v) - float(k)) <= 1e-9 * max(1, abs(float(v))): return ('ok', None)
    return ('wrong', float(v) if v.denominator > 1000 else str(v))

def norm(s): return re.sub(r'\s+', ' ', str(s)).strip().lower()

def word_faults(data):
    out = []
    seen = defaultdict(dict)
    for q in data:
        t = text(q)
        texts = [t] + ([re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', v.get('html', '')))).strip() for v in json.loads(q['words_lang']).values()] if q.get('words_lang') else [])
        for tt in texts:
            if re.search(r'\{[^}]*\}|\bundefined\b|\bNaN\b|Infinity|\[object|\bnull\b', tt): out.append((q['id'], 'an unfilled slot', tt))
            if re.search(r'(?<![\d.,])1 (boys|girls|children|people|sweets|marbles|beads|pictures|tickets|builders|cards|apples|pets|lots|groups)\b', tt): out.append((q['id'], 'a plural after 1', tt))
            if re.search(r'\d\.\d{7,}', tt) and 'standard form' not in tt and 'científica' not in tt: out.append((q['id'], 'float noise', tt))
            # a word said twice running ("between it and and the term", 25 Dec), outside a quotation (a passage quoted as printed) and beyond one
            # letter ("is the letter a a vowel"; Portuguese "de A a partir"); a reading lesson's drill of one word ("so, so") has a mark between
            m = re.search(r'(?i)\b([a-zà-ÿ]{2,}) \1\b', re.sub(r'“[^”]*”?', ' ', tt))
            if m and not re.search(r'(?i)\b(had had|that that)\b', m.group(0)): out.append((q['id'], 'a word twice running ("' + m.group(0) + '")', tt))
            if re.search(r'\b(?:go|goes|going|count|counts|jump|jumps) (?:up |down |on |back )?in s\b|\bin steps of s\b', tt): out.append((q['id'], 'a number lost before its unit', tt))
        if q.get('accept') and re.search(r'\d\.\d{7,}|\bNaN\b|undefined|Infinity', q['accept']): out.append((q['id'], 'float noise in the key', q['accept']))
        if q.get('accept') and any(re.fullmatch(r'[pms]', a) for a in alts(q)) and re.search(r'\d', t): out.append((q['id'], 'a key that lost its number', q['accept']))
        if q.get('wrong') is not None and q.get('accept') and q['wrong'].strip() in alts(q): out.append((q['id'], 'its planted wrong answer is one of its key\'s forms', q['wrong']))
        s = seen[q['set']]
        if t in s and q['at'] != 'essay': out.append((q['id'], 'the same words twice in its set (' + s[t] + ')', t))
        s[t] = q['id']
    return out

def run(data):
    counts = Counter(); faults = []
    for q in data:
        if q['at'] in ('essay', 'drawing', 'spoken') or q.get('scheme') or q.get('draw'): continue
        try: r = check(q)
        except Exception as e: r = ('error', repr(e))
        counts[r[0]] += 1
        if r[0] not in ('ok', 'unsolved'):
            faults.append({'id': q['id'], 'why': r[0] + (': worked out ' + str(r[1]) if r[0] == 'wrong' else ': ' + str(r[1])), 'words': text(q)[:200], 'key': (q.get('accept') or '')[:80]})
    for i, why, w in word_faults(data): faults.append({'id': i, 'why': why, 'words': w[:200]})
    return {'counts': dict(counts), 'faults': faults}

if __name__ == '__main__':
    data = json.load(open(sys.argv[1], encoding='utf8'))
    res = run(data)
    json.dump(res, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False)
    print('gen-solve:', res['counts'], len(res['faults']), 'fault(s)')
