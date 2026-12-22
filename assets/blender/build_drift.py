"""Run blender -b -t 2 -P assets/blender/build_drift.py from repository root."""
import bpy, math, json, os
from math import pi,sin,cos
out=os.path.abspath('public/drift')
white='eef3ff'; blue='205ada'; dark='293450'; glass='1261a8'; road='485066'; gold='ffc64a'; steel='788398'
def pt(x,y,z):return (x,-z,y)
def finish(obj,color,name):
    obj.name=name
    if color not in mats:
        m=bpy.data.materials.new(color)
        m.diffuse_color=[(v/255)**2.2 for v in bytes.fromhex(color)]+[1]
        mats[color]=m
    obj.data.materials.append(mats[color])
    return obj
def box(name,x,z,y,w,d,h,col):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pt(x,y,z))
    o=finish(bpy.context.object,col,name);o.scale=(w,d,h);return o
def cyl(name,x,z,y,r,h,c,n=12,top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if top is None else top,depth=h,location=pt(x,y,z))
    return finish(bpy.context.object,c,name)
def solid(name,x,z,w,d,h,y=0):
    bounds.append(dict(kind=name,min=dict(x=x-w/2,y=y,z=z-d/2),max=dict(x=x+w/2,y=y+h,z=z+d/2)))
def sign(x,z,y,k=1):
    for i,rows in enumerate([['11111','00100','00100','00100','00100'],['11111','00010','00100','01000','11111'],['11111','10000','10111','10001','11111']]):
        for j,row in enumerate(rows):
            for a,v in enumerate(row):
                if v=='1':box('TZG',x+(6*i+a-8)*.22*k,z,y+(2-j)*.22*k,.23*k,.12,.23*k,white)
def arch(x,z,w,d,h,base,c):
    p=[(-w/2,0)]+[(w*(i/12-.5),base+(h-base)*(1-(i/6-1)**2)) for i in range(13)]+[(w/2,0)]
    n=len(p);vs=[pt(x+a,b,z+side*d/2) for side in [-1,1] for a,b in p]
    fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    mesh=bpy.data.meshes.new('Vault');mesh.from_pydata(vs,[],fs)
    o=bpy.data.objects.new('Vault',mesh);bpy.context.collection.objects.link(o);finish(o,c,'Vault')
def hangar(x,z,w):
    arch(x,z,w,14,9,6,white);arch(x,z,w-2,14.2,8.25,5.5,dark)
    arch(x,z,w-1,12,9.23,6.5,blue)
    box('Door',x,z+7.18,2.3,w-4,.22,4.6,glass if earth else dark)
    for s in [-1,1]:
        box('Entry light',x+s*(w/2-2),z+7.34,2,.34,.3,3.8,gold)
        for t in [-4,0,4]:box('Window',x+s*w/2,z+t,3,.15,2,1.5,glass if earth else gold)
    sign(x,z+7.32,6.25,1.35);solid('TZG hangar',x,z,w,14.7,9.25)
def hut(name,x,z,w=8,d=7):
    box(name,x,z,2,w,d,4,white);box('Rim',x,z,4.35,w+.5,d+.5,.8,blue)
    for s in [-1,1]:box('Window',x+s*w*.19,z+d/2,2,w*.31,.18,1.9,glass)
    solid(name,x,z,w,d,4.75)
def lane(x,z,w,d):
    box('Shoulder',x,z,.015,w+.6,d+.6,.025,white);box('Road',x,z,.04,w,d,.028,road)
def light(x,z):
    cyl('Bollard',x,z,.37,.115,.74,dark,6);cyl('Beacon',x,z,.87,.16,.28,gold,6)
def street(x,z,dx,dz):
    cyl('Foot',x,z,.21,.24,.42,dark,8)
    cyl('Post',x,z,2.05,.105,3.8,steel,8)
    box('Arm',x+dx*.54,z+dz*.54,3.94,.18+abs(dx),.18+abs(dz),.18,dark)
    box('Hood',x+dx,z+dz,3.88,.52+.42*abs(dx),.52+.42*abs(dz),.21,dark)
    box('Lamp',x+dx,z+dz,3.7,.45+.38*abs(dx),.45+.38*abs(dz),.19,gold)
    solid('Streetlight',x,z,.34,.34,4.04)
    bounds[-1]['beam']=[x+dx*2.35,z+dz*2.35]
def dish(x,z):
    box('Platform',x,z,.25,8,7,.5,white);cyl('Pivot',x,z,1.9,1.55,3,dark,8,1)
    # Open, double-sided parabolic reflector facing the pad.
    rings=[(.08,0),(1.25,.13),(2.6,.57),(4,1.36)]
    verts=[(r*cos(a*pi/12),r*sin(a*pi/12),v) for r,v in rings for a in range(24)]
    faces=[(k*24+i,k*24+(i+1)%24,(k+1)*24+(i+1)%24,(k+1)*24+i) for k in range(3) for i in range(24)]
    mesh=bpy.data.meshes.new('Reflector');mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new('Dish',mesh);bpy.context.collection.objects.link(obj)
    obj.location=pt(x,3.35,z);obj.rotation_euler[1]=-.83;finish(obj,white,'Dish')
    o=cyl('Receiver',x-1.48,z,4.7,.09,4,steel);o.rotation_euler[1]=-.83
    cyl('Feed',x-2.96,z,6.05,.19,.36,dark,8)
    solid('dish',x,z,8,7,7.5)
for earth in [True,False]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats={};bounds=[]
    for y,r,c in [(.22,8,white),(.475,7,gold),(.526,6.35,dark)]:cyl('Landing pad',0,0,y,r,.44 if r==8 else .05,c,48)
    for x in [-1.55,1.55]:box('H',x,0,.562,.9,5,.02,white)
    box('H',0,0,.562,3,.9,.02,white)
    for i in range(8):light(8.35*cos(i*pi/4),8.35*sin(i*pi/4))
    if earth:
        hangar(-14,-42,17)
        hut('Crafting',-28,-38,8,12);hut('Trading',0,-45,9,8)
        hut('Utility',-47,-40);hut('Power',-28,-9)
        lane(-9,-26,82,6);lane(0,-15,5,16);lane(11,0,10,5);lane(-14,-31,6,6);lane(0,-35,5,13)
        lane(-49,-26,5,22);lane(-45,-16,9,4);lane(-28,-17,5,13);lane(18,-1,10,60);lane(27,14,12,5)
        for z in range(-24,28,6):
            box('Stripe',18,z,.07,.22,3,.02,white)
        for z in (-19,-9,5,16,26):
            street(12.45,z,1,0)
            if z!=16:street(23.55,z,-1,0)
        for i in range(7):box('Threshold',14.4+1.2*i,27,.07,.72,2,.02,white)
        street(-52,-19,1,0)
        for x in (-37,-22,-8,7,28):street(x,-22.45,0,-1)
        x,z=26,-37
        box('Headquarters',x,z,13,10,9,26,white);box('Glass',x,z+4.6,14,8,.3,22,glass)
        for i in range(7):box('Floor',x,z+4.8,5+i*3,8,.18,.18,dark)
        for a in [-3,0,3]:box('Frame',x+a,z+4.8,14,.2,.24,20,dark)
        box('Fascia',x,z+5,23,9,.5,4,dark);sign(x,z+5.4,23,1.7)
        box('Lobby',x,z,2.5,22,11,5,white);box('Door',x,z+5.55,2,5,.25,4,gold)
        for a in [-8,8]:box('Window',x+a,z+5.55,2.5,4,.25,2.5,glass)
        solid('HQ',x,z,10,10,26);solid('Lobby',x,z,22,11.5,5)
        x,z=-42,-16
        box('Control',x,z,6,4,4,12,white)
        for y,r,h,c,t in [(12,2.4,2,dark,4),(14.2,4,2.4,glass,4.7),(15.7,4.8,.65,white,4.8),(16.4,4,.8,blue,2)]:cyl('Control',x,z,y,r,h,c,8,t)
        solid('Tower',x,z,4,4,13);solid('Control',x,z,9,9,4,12)
        for x,z,y in [(26,-37,26),(-42,-16,17)]:
            cyl('Aerial',x,z,y+2,.15,4,steel);cyl('Tip',x,z,y+4,.24,.38,gold)
        dish(33,14)
    else:
        hangar(-26,-21,22);lane(-26,-6,6,16);lane(-17,0,20,6);
        for a in [-21,-16,-11]:box('Stripe',a,0,.07,2,.22,.02,white)
        dish(-38,3)
        for x in (-18,-11):
            for side in (-1,1):street(x,side*3.55,0,-side)
        for side in (-1,1):street(-26+side*3.55,-8,-side,0)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    path=out+('/earth' if earth else '/base')
    with open(path+'.json','w') as f:json.dump(bounds,f)
    bpy.ops.export_scene.gltf(filepath=path+'.glb',export_format='GLB',export_yup=True,export_normals=True,export_texcoords=False)
