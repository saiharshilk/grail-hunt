"""Floor plans, colours and decor of every store except the first.  python tools/layouts.py
Then bake the building: python tools/blender/store.py --store <id> --size 1536 --samples 64"""
import json
def shelf(i,k,x,z,rot,sign,w=2.6,levels=(.18,.6,1.02,1.44),per=6,top=1.95,d=.42,**o): return dict(id=i,kind=k,x=x,z=z,rot=rot,w=w,d=d,levels=list(levels),per=per,sign=sign,top=top,**o)
def rack(i,x,z,secs,sign,slots=13,ln=2.7): return dict(id=i,x=x,z=z,len=ln,slots=slots,section=secs[0],sections=secs,sign=sign)
S={}
# --- outlet: a warehouse full of blue tubs
bins=[dict(id=f"outlet-bin{r*3+c}",x=-6.6+c*4.0,z=-4.4+r*3.5,w=1.64,d=1.04,h=.76,slots=8,price=1,sign="$1 BIN") for r in range(3) for c in range(3)]
S["outlet"]=dict(room=dict(w=21,d=16,h=4.2),railY=1.62,racks=[],bins=bins,
 shelves=[shelf("outlet-shoes0","shoes",-5.4,-7.7,0,"SHOES $3",price=3),shelf("outlet-shoes1","shoes",-2.2,-7.7,0,"SHOES $3",price=3)],
 case=None,counter=dict(x=-7.4,z=5.6,w=3.2,d=.8),door=dict(x=7.4,w=2.0),spawn=dict(x=7.2,z=6.6,yaw=.55),
 windows=[[-8.6,-5.6],[1.4,4.4]],aisles=[-6.2,-2.1,1.4,4.35],links=[4.2,-9.0],walk=[-7.6,2.4],
 blocks=[[7.6,-6.4,3.2,2.0],[9.7,-1.6,1.0,2.2],[4.0,-7.3,1.9,1.0],[-4.6,-2.65,.3,.3],[-.6,-2.65,.3,.3],[-4.6,.85,.3,.3],[-.6,.85,.3,.3],[5.4,6.4,.46,.34]],
 theme=dict(floor="concrete",floorBase="#a9a59c",wall=["#dfe3e2","#dfe3e2","#f0b52a","#26282c"],wallBase="#dfe3e2",ceiling="open",ceilingBase="#c9cccb",wood="#9a8f7a",sign="#1c50bb",sign2="#1c50bb",ink="#ffffff",frame="#4a4f55",skirt="#6f7276",back="#b9b5a8",counter="#4a4f55",tub="#1f5ad0",light="#f4f8ff",gain=.8,name="LAST STOP OUTLET",tag="everything must go. today.",font="cond",nameBg="#f0b52a",nameInk="#26282c"),
 decor=[["pallet",7.6,-6.4,3],["pallet",6.6,-6.6,2],["pallet",8.7,-6.5,4],["cage",9.7,-2.2],["cage",9.7,-1.0],["pallet",4.4,-7.3,2],["pallet",3.6,-7.3,3],["column",-4.6,-2.65],["column",-.6,-2.65],["column",-4.6,.85],["column",-.6,.85],["poster","POSTER5",10.49,2.2,2.2,1.5,1.0,-90],["poster","POSTER1",-10.49,2.4,-2.2,1.7,.85,90],["poster","POSTER4",10.49,2.2,4.6,1.5,.75,-90],["name",-.2,3.3,-7.99,4.6,.84,0],["baskets",5.4,6.4]])
# --- rewind: nineties, wood panelling
S["rewind"]=dict(room=dict(w=15,d=13,h=3.2),railY=1.62,
 racks=[rack("rewind-rack0",-4.4,-3.3,["jackets"],"JACKETS"),rack("rewind-rack1",-.6,-3.3,["hoodies","sweats"],"SWEATS & HOODIES"),rack("rewind-rack2",-4.4,-1.0,["tees"],"BAND & TOUR TEES"),rack("rewind-rack3",-.6,-1.0,["tees","shirts2"],"JERSEYS & TEES"),rack("rewind-rack4",-4.4,1.3,["denim","shorts"],"DENIM"),rack("rewind-rack5",-.6,1.3,["pants","shirts"],"WORKWEAR")],
 bins=[],shelves=[shelf("rewind-shoes0","shoes",-1.0,-6.2,0,"KICKS",levels=(.18,.6,1.02,1.44)),shelf("rewind-hats0","hats",2.0,-6.2,0,"HATS",levels=(.55,1.0,1.45)),shelf("rewind-acc0","accessories",7.2,-3.0,-90,"BELTS & BITS",levels=(.5,.95,1.4),per=5)],
 case=dict(id="rewind-case0",x=6.9,z=.6,rot=-90,w=2.6,d=.6,slots=5,sign="HOLY GRAILS"),counter=dict(x=-4.7,z=3.9,w=3.0,d=.8),door=dict(x=4.4,w=1.8),spawn=dict(x=4.2,z=5.1,yaw=.5),
 windows=[[-6.8,-3.6],[-2.6,1.6]],aisles=[-4.6,-2.15,.15,2.6],links=[1.9,-6.6],walk=[-5.6,.9],
 blocks=[[-5.0,-6.05,2.8,.8],[6.3,5.6,.9,.9],[5.6,-5.9,1.7,.9]],
 theme=dict(floor="planks",floorBase="#8a5a38",wall=["#d9883a","#7a4a2c","#5e3620","#f0d49a"],wallBase="#c98a4e",ceiling="tiles",ceilingBase="#e6dcc6",wood="#8a5632",sign="#5a2a6a",sign2="#1f7a78",ink="#ffe9a8",frame="#5e3620",skirt="#3f2616",back="#a9764a",counter="#5a2a6a",tub="#1f5ad0",light="#fff0d8",gain=1.3,name="REWIND VINTAGE",tag="if it was cool in 1994",font="bubbly",nameBg="#5a2a6a",nameInk="#ffd24a"),
 decor=[["crates",-5.0,-6.05],["arcade",6.3,5.6],["arcade",5.2,-5.95],["arcade",6.0,-5.95],["poster","POSTER0",-7.49,1.9,-2.8,.9,1.2,90],["poster","POSTER3",-7.49,1.9,-1.6,.9,1.2,90],["poster","POSTER7",-7.49,1.9,-.4,.9,1.2,90],["poster","POSTER2",-7.49,1.9,.8,.9,1.2,90],["poster","POSTER7",7.49,1.9,3.2,.9,1.2,-90],["name",-5.0,2.5,-6.49,3.2,.58,0],["rug",4.2,2.6,2.6,1.9,"#7a2430","#d99f3a"],["plant",-7.0,2.6,.8],["bulbs",-4.4,-.6],["bulbs",-.6,-.6]])
# --- sole: clean sneaker wall
S["sole"]=dict(room=dict(w=13,d=11,h=3.3),railY=1.62,
 racks=[rack("sole-rack0",-.4,-1.4,["hoodies","sweats"],"HOODIES",12),rack("sole-rack1",-.4,1.0,["tees"],"TEES",12)],
 bins=[],shelves=[shelf("sole-shoes0","shoes",-3.6,-5.2,0,"RETROS"),shelf("sole-shoes1","shoes",-.6,-5.2,0,"RUNNERS"),shelf("sole-shoes2","shoes",2.4,-5.2,0,"SLIMS & SLIDES"),shelf("sole-shoes3","shoes",-6.2,-2.6,90,"FRESH IN"),shelf("sole-shoes4","shoes",-6.2,.5,90,"USED PAIRS"),shelf("sole-hats0","hats",6.2,-2.8,-90,"HATS",levels=(.55,1.0,1.45))],
 case=dict(id="sole-case0",x=5.95,z=.4,rot=-90,w=2.6,d=.6,slots=5,sign="DEADSTOCK"),counter=dict(x=-3.6,z=3.4,w=2.8,d=.8),door=dict(x=3.8,w=1.8),spawn=dict(x=3.7,z=4.2,yaw=.45),
 windows=[[-5.8,-2.8],[-1.8,1.8]],aisles=[-3.4,-.2,2.2],links=[3.4,-4.2],walk=[-1.6,1.0],
 blocks=[[3.4,-1.9,.6,1.7],[5.9,4.7,.9,.9],[5.4,-5.0,1.4,.9]],
 theme=dict(floor="terrazzo",floorBase="#cfd0cf",wall=["#eceded","#1f2124","#d8301f","#1f2124"],wallBase="#d5d6d6",ceiling="open",ceilingBase="#8f9295",wood="#d9d2c4",sign="#17181a",sign2="#d8301f",ink="#ffffff",frame="#17181a",skirt="#17181a",back="#f4f4f2",counter="#17181a",tub="#1f5ad0",light="#f6f9ff",gain=.82,name="SOLE EXCHANGE",tag="buy. sell. crease.",font="futuraIt",nameBg="#d8301f",nameInk="#ffffff"),
 decor=[["bench",3.4,-1.9,90,"#17181a"],["boxes",5.4,-5.0],["boxes",5.9,4.7],["poster","POSTER8",-6.49,2.55,3.6,1.7,.85,90],["poster","POSTER8",6.49,1.9,2.9,1.7,.85,-90],["name",-.6,2.85,-5.49,3.6,.6,0],["strip",-.6,-3.6,9],["strip",-.6,-.2,9],["strip",-.6,3.0,9]])
# --- encore: consignment with a doorbell
S["encore"]=dict(room=dict(w=15,d=12,h=3.7),railY=1.62,
 racks=[rack("encore-rack0",-3.8,-2.4,["jackets"],"COATS & JACKETS",9,2.5),rack("encore-rack1",.2,-2.4,["womens","sweats"],"DRESSES & KNITS",9,2.5),rack("encore-rack2",-3.8,.5,["tees","hoodies","shirts"],"SHIRTS & TOPS",9,2.5),rack("encore-rack3",.2,.5,["denim","pants","shorts"],"TROUSERS & SKIRTS",9,2.5)],
 bins=[],shelves=[shelf("encore-bags0","bags",-4.6,-5.7,0,"HANDBAGS",w=3.0,levels=(.2,.81,1.42),per=4,top=2.04,d=.46),shelf("encore-bags1","bags",-1.2,-5.7,0,"SHOULDER BAGS",w=3.0,levels=(.2,.81,1.42),per=4,top=2.04,d=.46),shelf("encore-shoes0","shoes",2.2,-5.7,0,"SHOES",levels=(.35,.9,1.45),per=5),shelf("encore-acc0","accessories",7.2,-2.8,-90,"SILK & JEWELRY",levels=(.5,.95,1.4),per=5)],
 case=dict(id="encore-case0",x=6.85,z=.7,rot=-90,w=2.6,d=.6,slots=5,sign="THE VAULT"),counter=dict(x=-4.9,z=3.6,w=3.0,d=.8),door=dict(x=4.4,w=2.0),spawn=dict(x=4.2,z=4.7,yaw=.5),
 windows=[[-6.8,-3.6],[-2.4,1.6]],aisles=[-3.9,-.95,2.0],links=[2.4,-6.2],walk=[-5.0,1.6],
 blocks=[[3.6,-1.2,1.0,1.0],[6.7,5.2,.8,.8],[-7.0,-3.6,.7,.7],[5.4,-5.3,1.1,1.0]],
 theme=dict(floor="herring",floorBase="#b08a5e",wall=["#f3ece0","#e6d9c4","#c9a45a","#c9a45a"],wallBase="#efe6d6",ceiling="plain",ceilingBase="#f6f1e8",wood="#5a3d2a",sign="#1d1d20",sign2="#1d1d20",ink="#e3c27a",frame="#1d1d20",skirt="#e9dfcc",back="#efe6d6",counter="#f1ece2",tub="#1f5ad0",light="#fff4e6",gain=.92,tint=[.93,1,1.17],name="ENCORE",tag="consignment, by appointment or luck",font="didone",nameBg="#1d1d20",nameInk="#e3c27a"),
 decor=[["pouf",3.6,-1.2,.42,"#7a2f3a"],["rug",3.6,-1.2,2.4,2.4,"#c9a45a","#efe3cf"],["rug",4.4,4.7,2.2,1.4,"#1d1d20","#c9a45a"],["plant",6.7,5.2,1.1],["plant",-7.0,-3.6,1.1],["form",5.1,-5.3],["form",5.9,-5.1],["poster","POSTER6",-7.49,1.95,-1.6,1.7,.85,90],["poster","POSTER6",7.49,1.95,3.2,1.7,.85,-90],["name",-1.2,3.0,-5.99,3.4,.62,0],["mirror",-7.46,.8,90],["globe",-3.8,-1.0],["globe",.2,-1.0],["globe",3.6,-1.2],["globe",-1.8,2.6],["globe",3.6,2.8]])
# --- rummage: a church basement, folding tables and a piano
S["rummage"]=dict(room=dict(w=14,d=11,h=3.0),railY=1.62,
 racks=[rack("rummage-rack0",-3.9,-2.5,["jackets"],"COATS",12),rack("rummage-rack1",-.4,-2.5,["womens","sweats"],"LADIES & KNITS",12),rack("rummage-rack2",-3.9,.1,["shirts","shirts2"],"MENS",12),rack("rummage-rack3",-.4,.1,["tees","pants","denim"],"ODDS & ENDS",12)],
 bins=[dict(id="rummage-bin0",x=3.6,z=-1.2,w=1.64,d=1.04,h=.76,slots=8,price=2,sign="$2 BIN")],
 shelves=[shelf("rummage-acc0","accessories",-3.4,-5.2,0,"JEWELRY & SCARVES",levels=(.5,.95,1.4),per=5),shelf("rummage-bags0","bags",-.4,-5.2,0,"PURSES",levels=(.2,.81,1.42),per=4,top=2.04,d=.46),shelf("rummage-hats0","hats",2.6,-5.2,0,"HATS",levels=(.55,1.0,1.45))],
 case=None,counter=dict(x=-4.4,z=3.3,w=2.8,d=.8),door=dict(x=4.2,w=1.8),spawn=dict(x=4.0,z=4.2,yaw=.5),
 windows=[[-6.2,-3.4],[-2.2,1.8]],aisles=[-3.9,-1.2,1.5],links=[1.9,-5.9],walk=[-5.0,.8],
 blocks=[[6.1,-3.4,1.4,1.7],[6.5,.4,.9,2.1],[5.3,-5.1,1.0,.8],[6.5,4.3,.7,1.2]],
 theme=dict(floor="carpet",floorBase="#5c6e58",wall=["#ece2c8","#8d6a44","#6d4f30","#6d4f30"],wallBase="#ddd0b0",ceiling="tiles",ceilingBase="#ece8dc",wood="#a67c4e",sign="#3c5a48",sign2="#8a3a2e",ink="#fff6de",frame="#6d4f30",skirt="#5a4028",back="#d8c49a",counter="#8a3a2e",tub="#1f5ad0",light="#fff2dc",name="ST. BRENDA'S RUMMAGE",tag="all proceeds fix the roof",font="serif",nameBg="#ece2c8",nameInk="#3c5a48",gain=1.05),
 decor=[["piano",6.2,-3.4],["chairs",6.5,.4],["urn",5.3,-5.1],["chairs",6.5,4.3],["poster","POSTER9",-6.99,1.75,-1.6,1.7,.85,90],["poster","POSTER10",6.99,1.95,-1.2,.9,1.2,-90],["poster","POSTER10",-6.99,1.75,.6,.9,1.2,90],["name",-.4,2.62,-5.49,3.4,.5,0],["rug",3.9,1.6,2.0,1.5,"#8a3a2e","#d9b36a"],["plant",-6.5,-4.8,.8],["bunting",-6.6,6.6,-.9],["bunting",-6.6,6.6,1.4]])
# --- summit: outdoor gear, plywood and rope
S["summit"]=dict(room=dict(w=16,d=13,h=3.9),railY=1.62,
 racks=[rack("summit-rack0",-4.6,-3.4,["jackets"],"SHELLS",13),rack("summit-rack1",-.8,-3.4,["jackets"],"DOWN & FLEECE",13),rack("summit-rack2",-4.6,-.9,["sweats","hoodies"],"MIDLAYERS",13),rack("summit-rack3",-.8,-.9,["tees","shirts"],"TEES & FLANNEL",13),rack("summit-rack4",-4.6,1.6,["pants","shorts"],"TRAIL PANTS",13)],
 bins=[],shelves=[shelf("summit-shoes0","shoes",-3.6,-6.2,0,"BOOTS & TRAIL"),shelf("summit-bags0","bags",-.5,-6.2,0,"PACKS",levels=(.2,.81,1.42),per=4,top=2.04,d=.46),shelf("summit-hats0","hats",7.7,-3.2,-90,"CAPS & BEANIES",levels=(.55,1.0,1.45))],
 case=dict(id="summit-case0",x=7.35,z=.4,rot=-90,w=2.6,d=.6,slots=5,sign="HIGH CAMP"),counter=dict(x=-5.3,z=4.0,w=3.0,d=.8),door=dict(x=4.6,w=2.0),spawn=dict(x=4.4,z=5.1,yaw=.5),
 windows=[[-7.2,-4.0],[-2.6,1.8]],aisles=[-4.7,-2.15,.35,2.9],links=[2.0,-6.9],walk=[-5.8,.8],
 blocks=[[3.9,-4.6,2.5,2.0],[-.4,1.7,1.7,.6],[7.2,4.6,1.0,2.6],[4.6,-1.0,.9,.9]],
 theme=dict(floor="ply",floorBase="#c9a673",wall=["#e6dcc4","#3f5a46","#d8702a","#2c3f32"],wallBase="#cdc4a8",ceiling="open",ceilingBase="#c4b898",wood="#c29a62",sign="#2c3f32",sign2="#d8702a",ink="#fff4dc",frame="#2c3f32",skirt="#2c3f32",back="#d9b985",counter="#3f5a46",tub="#1f5ad0",light="#fff6e8",name="SUMMIT EXCHANGE",tag="used up there. sold down here.",font="narrow",nameBg="#2c3f32",nameInk="#f2b04a",gain=.9),
 decor=[["tent",3.9,-4.6],["log",-.4,1.7],["kayak",7.55,4.6],["fire",4.6,-1.0],["climb",7.97,-6.2,5.6],["poster","POSTER2",-7.99,2.1,-3.4,.9,1.2,90],["poster","POSTER11",-7.99,2.1,-1.2,1.7,.85,90],["poster","POSTER2",-7.99,2.1,1.0,.9,1.2,90],["name",-2.0,3.0,-6.49,4.0,.68,0],["plant",3.0,5.9,.9],["pine",2.2,-6.0],["pine",6.2,-6.0],["pine",5.9,2.6]])
# --- kura: Tokyo imports in dark cedar
S["kura"]=dict(room=dict(w=13,d=12,h=3.2),railY=1.62,
 racks=[rack("kura-rack0",-3.4,-3.0,["jackets"],"OUTER",11),rack("kura-rack1",.2,-3.0,["hoodies","sweats"],"SWEAT & KNIT",11),rack("kura-rack2",-3.4,-.6,["tees","shirts","shirts2"],"TEES & SHIRTS",11),rack("kura-rack3",.2,-.6,["denim","pants","shorts"],"SELVEDGE",11)],
 bins=[],shelves=[shelf("kura-shoes0","shoes",-3.2,-5.7,0,"KUTSU"),shelf("kura-hats0","hats",-.2,-5.7,0,"CAPS",levels=(.55,1.0,1.45)),shelf("kura-acc0","accessories",6.2,-3.2,-90,"KOMONO",levels=(.5,.95,1.4),per=5)],
 case=dict(id="kura-case0",x=5.85,z=.2,rot=-90,w=2.6,d=.6,slots=5,sign="THE ARCHIVE"),counter=dict(x=-3.9,z=3.6,w=2.8,d=.8),door=dict(x=3.8,w=1.8),spawn=dict(x=3.7,z=4.7,yaw=.5),
 windows=[[-5.8,-3.0],[-2.0,1.6]],aisles=[-4.3,-1.8,1.4],links=[2.4,-5.4],walk=[-4.6,1.4],
 blocks=[[3.6,-5.2,1.9,1.3],[5.9,3.0,.9,1.8],[-.9,2.1,1.5,.5],[2.2,5.5,.5,.5]],
 theme=dict(floor="slate",floorBase="#5a5a58",wall=["#efe8da","#3a2a22","#b5202c","#2a1d17"],wallBase="#d9cfbc",ceiling="open",ceilingBase="#8a7460",wood="#4a3226",sign="#b5202c",sign2="#1d2436",ink="#fff6e4",frame="#2a1d17",skirt="#2a1d17",back="#d9c7a4",counter="#2a1d17",tub="#1f5ad0",light="#fff0da",name="KURA TOKYO",tag="imported by hand luggage",font="heavy",nameBg="#b5202c",nameInk="#fff6e4",gain=1.15),
 decor=[["tatami",3.6,-5.2],["vending",5.95,2.6],["vending",5.95,3.45],["bench",-.9,2.1,0,"#4a3226"],["bonsai",3.6,-5.2],["noren",3.8,5.9],["lantern",-3.4,-1.8],["lantern",.2,-1.8],["lantern",-1.6,.8],["lantern",2.9,-1.8],["lantern",2.9,1.6],["poster","POSTER12",-6.49,1.95,-2.6,.9,1.2,90],["poster","POSTER13",-6.49,1.95,-1.0,.9,1.2,90],["poster","POSTER12",-6.49,1.95,.6,.9,1.2,90],["poster","POSTER13",3.6,2.0,-5.99,1.5,1.0,0],["name",-1.7,2.72,-5.99,3.4,.56,0],["plant",2.2,5.5,.7]])
# --- home: one big room, most of it closet
S["home"]=dict(home=True,room=dict(w=14,d=11,h=3.1),railY=1.62,
 racks=[rack("home-rack0",-5.0,-2.9,["jackets"],"JACKETS",14),rack("home-rack1",-1.6,-2.9,["hoodies","sweats"],"HOODIES & KNITS",14),rack("home-rack2",-5.0,-.6,["tees"],"TEES",14),rack("home-rack3",-1.6,-.6,["shirts","shirts2","womens"],"SHIRTS & DRESSES",14),rack("home-rack4",-5.0,1.7,["denim","pants","shorts"],"PANTS & SKIRTS",14),rack("home-rack5",-1.6,1.7,["jackets"],"EVERYTHING ELSE",14)],
 bins=[],shelves=[shelf("home-shoes0","shoes",-5.4,-5.2,0,"SHOES"),shelf("home-shoes1","shoes",-2.6,-5.2,0,"MORE SHOES"),shelf("home-bags0","bags",.2,-5.2,0,"BAGS",levels=(.2,.81,1.42),per=4,top=2.04,d=.46),shelf("home-hats0","hats",3.0,-5.2,0,"HATS",levels=(.55,1.0,1.45)),shelf("home-acc0","accessories",5.6,-5.2,0,"LITTLE THINGS",w=2.2,levels=(.5,.95,1.4),per=5)],
 case=dict(id="home-case0",x=6.35,z=-2.1,rot=-90,w=2.6,d=.6,slots=5,sign="THE GRAILS"),counter=dict(x=-4.2,z=4.3,w=2.4,d=.8),door=dict(x=4.0,w=1.1),spawn=dict(x=3.7,z=4.1,yaw=.6),
 windows=[[-5.7,-2.7],[-1.3,1.9]],aisles=[-3.9,-1.7],links=[1.0,-6.7],walk=[-5,0],
 blocks=[[5.85,1.7,2.3,1.8],[6.6,.45,.6,.6],[2.4,.7,2.1,.95],[2.4,-1.0,1.1,.6],[.3,5.15,2.6,.5],[6.55,3.2,.5,.5]],
 theme=dict(floor="herring",floorBase="#b08a5e",wall=["#ebe5d8","#55695f","#b98a56","#8a6440"],wallBase="#d5d2c4",ceiling="plain",ceilingBase="#f3efe6",wood="#8a5f3c",sign="#2b2926",sign2="#2b2926",ink="#f3ead6",frame="#6d4b30",skirt="#6d4b30",back="#d9c7a4",counter="#8a5f3c",tub="#1f5ad0",light="#fff0d8",name="HOME",tag="",font="narrow",nameBg="#2b2926",nameInk="#f3ead6",gain=.94,tint=[.88,1,1.2]),
 decor=[["bed",5.85,1.7],["nightstand",6.6,.45],["sofa",2.4,.7],["table",2.4,-1.0],["rug",2.4,-.8,3.0,2.3,"#8a3a2e","#d9b98a"],["rug",3.7,3.9,1.5,.9,"#2f4d59","#c9a45a"],["sideboard",.3,5.15],["plant",6.55,3.2,1.0],["mirror",6.97,4.4,-90],["poster","POSTER7",-6.99,2.15,-1.75,.9,1.2,90],["poster","POSTER3",-6.99,2.15,.55,.9,1.2,90],["poster","POSTER12",6.99,2.0,1.7,.9,1.2,-90],["poster","POSTER13",6.99,1.95,3.1,.8,1.1,-90],["globe",2.4,-.2],["bulbs",-1.6,.5],["bulbs",-5.0,.5]])
for k,v in S.items(): json.dump(v,open(f"src/data/stores/{k}.json","w"),indent=1)
