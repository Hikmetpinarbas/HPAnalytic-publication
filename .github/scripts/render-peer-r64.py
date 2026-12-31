"""Reproducible no-JS peer chart fallback. Input: published Premier HTML."""
from html.parser import HTMLParser
from pathlib import Path
import json, math, subprocess, tempfile, csv, argparse
import numpy as np
import matplotlib
matplotlib.use("Agg")
matplotlib.rcParams["svg.hashsalt"]="HPAnalytic-r64"
import matplotlib.pyplot as plt
class Data(HTMLParser):
 def __init__(self): super().__init__();self.active=False;self.raw=""
 def handle_starttag(self,t,a):
  if t=="script" and "decision-data" in dict(a).get("class",""):self.active=True
 def handle_data(self,d):
  if self.active:self.raw+=d
 def handle_endtag(self,t):
  if t=="script":self.active=False
ap=argparse.ArgumentParser();ap.add_argument("--site",default=".");ap.add_argument("--out",required=True);a=ap.parse_args()
root=Path(a.site);out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
r=Path(__file__).with_name("validate-peer-r64.R")
for slug in ("kislyak","boteli"):
 p=Data();p.feed((root/("premier-"+slug+".html")).read_text());data=json.loads(p.raw)["peerComparison"]
 pts=[data["target"],*data["peers"]];xy=np.array([[q["x"],q["y"]] for q in pts],dtype=float)
 assert len(pts)>=3 and np.isfinite(xy).all()
 with tempfile.TemporaryDirectory() as tmp:
  inp=Path(tmp)/"xy.csv";res=Path(tmp)/"r.csv"
  np.savetxt(inp,xy,delimiter=",",header="x,y",comments="")
  subprocess.run(["Rscript","--vanilla",str(r),str(inp),str(res)],check=True,capture_output=True)
  got=np.loadtxt(res);cov=np.cov(xy.T,ddof=1)
  expected=[*xy.mean(axis=0),cov[0,0],cov[1,1],cov[0,1]]
  assert np.allclose(got,expected,rtol=1e-10,atol=1e-10),(slug,got,expected)
 fig,ax=plt.subplots(figsize=(8,5.2),facecolor="#0A0A0C")
 ax.set_facecolor("#0F0F13");ax.grid(color="#2A2A33",linewidth=.7);ax.set_axisbelow(True)
 for i,q in enumerate(pts):
  col="#B4FF39" if i==0 else "#8A8A93"
  ax.scatter(q["x"],q["y"],s=130 if i==0 else 55,c=col,edgecolors="#0A0A0C",linewidths=1.3,zorder=3)
  ax.annotate(q["name"],(q["x"],q["y"]),xytext=(6,7 if i%2==0 else -13),textcoords="offset points",fontsize=8,color=col,clip_on=False)
 ax.margins(x=.25,y=.24)
 ax.set_xlabel(data["xLabel"],color="#F4F2EC",fontsize=10)
 ax.set_ylabel(data["yLabel"],color="#F4F2EC",fontsize=10)
 ax.tick_params(colors="#A8A8B1",labelsize=8)
 for spine in ax.spines.values():spine.set_color("#2A2A33")
 fig.subplots_adjust(left=.16,right=.91,bottom=.18,top=.91)
 fig.savefig(out/(slug+"-akran.svg"),format="svg",metadata={"Date":None})
 plt.close(fig)
 print(slug,"R/Python parity PASS",len(pts))
