# python3 tools/firstworldcup.py <clean cm0102.exe 3.9.68>: makes src/exe/data/firstworldcup.json and adds its places to original.json. Needs capstone.
# The nations: "FIFA World Cup" pages of Wikipedia for 2006 to 2026 (read 2026-12-30).
import capstone,struct,json,re,sys
B=0x400000; d=open(sys.argv[1],'rb').read(); md=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_32)
K={}   # name of a nation -> address of its key id (set_key_ids 0x601a40: push name, compare, mov [id])
for m in re.finditer(rb'\x68(...\x00)',d[0x208000:0x214000],re.S):
  o=m.start()+0x208000; a=struct.unpack('<I',m[1])[0]-B
  if not 0x580000<a<len(d): continue
  t=re.search(rb'\xa3(....)|\x89[\x05\x0d\x15\x1d\x35\x3d](....)',d[o:o+60],re.S); v=struct.unpack('<I',t[1] or t[2])[0] if t else 0
  if 0x9cf100<v<0x9cf600: K.setdefault(d[a:d.find(b'\0',a)].decode('latin1'),v)
K['China PR']=0x9cf298
N=dict(ARG='Argentina',AUS='Australia',BEL='Belgium',BRA='Brazil',CAN='Canada',CMR='Cameroon',CRC='Costa Rica',CRO='Croatia',DEN='Denmark',ECU='Ecuador',ENG='England',ESP='Spain',FRA='France',GER='Germany',GHA='Ghana',IRN='Iran',JPN='Japan',KOR='South Korea',KSA='Saudi Arabia',MAR='Morocco',MEX='Mexico',NED='Holland',POL='Poland',POR='Portugal',QAT='Qatar',SEN='Senegal',SRB='Yugoslavia',SCG='Yugoslavia',SUI='Switzerland',TUN='Tunisia',URU='Uruguay',USA='United States',WAL='Wales',COL='Colombia',EGY='Egypt',ISL='Iceland',NGA='Nigeria',PAN='Panama',PER='Peru',RUS='Russia',SWE='Sweden',ALG='Algeria',BIH='Bosnia-Herzegovina',CHI='Chile',CIV='Ivory Coast',GRE='Greece',HON='Honduras',ITA='Italy',NZL='New Zealand',PAR='Paraguay',PRK='North Korea',RSA='South Africa',SVK='Slovakia',SVN='Slovenia',ANG='Angola',CZE='Czech Republic',TOG='Togo',TRI='Trinidad & Tobago',UKR='Ukraine',NOR='Norway',AUT='Austria')
T={ # start year: holder, host, all 32
2005:('BRA','GER','ANG ARG AUS BRA CIV CRC CRO CZE ECU ENG ESP FRA GER GHA IRN ITA JPN KOR KSA MEX NED PAR POL POR SCG SUI SWE TOG TRI TUN UKR USA'),
2009:('ITA','RSA','ALG ARG AUS BRA CHI CIV CMR DEN ENG ESP FRA GER GHA GRE HON ITA JPN KOR MEX NED NGA NZL PAR POR PRK RSA SRB SUI SVK SVN URU USA'),
2013:('ESP','BRA','ALG ARG AUS BEL BIH BRA CHI CIV CMR COL CRC CRO ECU ENG ESP FRA GER GHA GRE HON IRN ITA JPN KOR MEX NED NGA POR RUS SUI URU USA'),
2017:('GER','RUS','ARG AUS BEL BRA COL CRC CRO DEN EGY ENG ESP FRA GER IRN ISL JPN KOR KSA MAR MEX NGA PAN PER POL POR RUS SEN SRB SUI SWE TUN URU'),
2021:('FRA','QAT','ARG AUS BEL BRA CAN CMR CRC CRO DEN ECU ENG ESP FRA GER GHA IRN JPN KOR KSA MAR MEX NED POL POR QAT SEN SRB SUI TUN URU USA WAL'),
# 48 teams in 2026, the game has 32 places: the 32 of the knockout stage, with Iran and South Korea for Cape Verde and Congo DR (nine African teams do not go into eight groups)
2025:('ARG','USA','MEX RSA SUI CAN BIH BRA MAR USA AUS PAR GER CIV ECU NED JPN SWE BEL EGY ESP FRA NOR SEN ARG AUT ALG COL POR ENG CRO GHA IRN KOR')}
def at(a,n): return d[a-B:a-B+n].hex()
slots=[i for i in md.disasm(d[0x92db62-B:0x92db67-B],0x92db62)]+[i for i in md.disasm(d[0x92dbd5-B:0x92dfc4-B],0x92dbd5) if i.bytes[0]==0xa1 and 0x9cf200<=struct.unpack('<I',i.bytes[1:5])[0]<0x9cf600]
assert len(slots)==30
ROW={2009:[(0x5f9a91,'8b15%s'),(0x5f9ac2,'8b16c682840000000090')],2013:[(0x5f9acc,'a1%s'),(0x5f9ad9,'83caff909090'),(0x5f9b1b,'8b0ec681a60000000090')],2017:[(0x5f9b25,'8b15%s'),(0x5f9b65,'8b16c682c80000000090')],2021:[(0x5f9b6f,'a1%s'),(0x5f9bac,'8b06c680ea0000000090')],2025:[(0x5f9bb6,'8b0d%s'),(0x5f9bfa,'c6820c0100000090')]}
out={}
for y,(holder,host,l) in T.items():
  l=l.split(); assert len(l)==32==len(set(l)),(y,len(l)); assert holder in l and host in l
  k=lambda c:struct.pack('<I',K[N[c]]).hex(); W=[K[N[c]] for c in l if c not in(holder,host)]; assert len(set(W))==30
  have=[struct.unpack('<I',i.bytes[1:5])[0] for i in slots]; rest=iter([w for w in W if w not in have]); P=[]
  for i,h in zip(slots,have):
    if h not in W: P.append([i.address-B,'a1'+struct.pack('<I',next(rest)).hex()])
  assert next(rest,None) is None
  # build_team_slots 0x92da40, its part for 2002 only (from 0x92dfc4): in the year of the first World Cup the count is 32 and slot 0 the real holder. So no team
  # of a qualifying section comes in (add_qualified_team 0x92e740, its box "1110" off) and seed_teams 0x92f230 finds the list full
  a=0x92dfd0; c=bytearray(bytes.fromhex('66c746362000')+bytes.fromhex('a1'+k(holder))+bytes.fromhex('8d0cc0c1e10403c8a1a823ae008d0c4851'))
  c+=b'\xe8'+struct.pack('<i',0x53b3d0-(a+len(c)+5)); c+=bytes.fromhex('83c4048b4e148901'); c+=b'\xe9'+struct.pack('<i',0x92e72d-(a+len(c)+5))
  P+=[[0x92dfc4-B,'66817e40'+struct.pack('<H',y+1).hex()],[a-B,bytes(c).hex()],[0x92e7a1-B,'9090909090']]
  # the qualifiers of Europe, South America and Asia begin with the next campaign, as in 2001 (2004)
  P+=[[o,struct.pack('<H',y+3).hex()] for o in (0x5182dc,0x52036e,0x511cb8)]
  for r in ROW.get(y,[]): P.append([r[0]-B,r[1]%k(host) if '%s' in r[1] else r[1]])
  out[y]=[[o,h] for o,h in P]
rng={}
for P in out.values():
  for o,h in P:
    n=len(h)//2; rng[o]=max(rng.get(o,0),n)
json.dump(out,open('src/exe/data/firstworldcup.json','w'),separators=(',',':'))
o=json.load(open('src/exe/data/original.json')); have={r[0] for r in o['ranges']}
o['ranges']+= [[a,d[a:a+n].hex()] for a,n in sorted(rng.items()) if a not in have]
o['ranges'].sort(key=lambda r:r[0]); json.dump(o,open('src/exe/data/original.json','w'),separators=(',',':'))
