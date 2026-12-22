import AppKit
// Draw the desk terminal at integer grid coordinates, scaled for the Dock.
func makeIcon(_ size:Int,_ path:String) {
    guard let bmp=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:size,pixelsHigh:size,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:size*4,bitsPerPixel:32),let pixels=bmp.bitmapData else {exit(1)}
    func rect(_ x:Int,_ y:Int,_ w:Int,_ h:Int,_ color:UInt32){
        let s=Double(size)/64
        for j in Int((Double(y)*s).rounded())..<Int((Double(y+h)*s).rounded()){
            for i in Int((Double(x)*s).rounded())..<Int((Double(x+w)*s).rounded()){
                let ptr=pixels+(j*size+i)*4
                ptr[0]=UInt8(color>>16);ptr[1]=UInt8((color>>8)&255);ptr[2]=UInt8(color&255);ptr[3]=255
            }
        }
    }
    for j in 0..<size { for i in 0..<size {
        let x=max(0,abs((Double(i)+0.5)*64/Double(size)-32)-14),y=max(0,abs((Double(j)+0.5)*64/Double(size)-32)-14)
        let d=pow(x,2.4)+pow(y,2.4)
        let ptr=pixels+(j*size+i)*4
        if d < pow(13.0,2.4) {
            let v=Double(j)/Double(size),e=d>pow(12.4,2.4) ? 20.0:0.0
            ptr[0]=UInt8(49-v*28+e);ptr[1]=UInt8(51-v*28+e);ptr[2]=UInt8(81-v*33+e);ptr[3]=255
        }else{ptr[0]=0;ptr[1]=0;ptr[2]=0;ptr[3]=0}
    } }
    let ink:UInt32=0x171933,m:UInt32=0x80e6bb,hi:UInt32=0xc0ffe0,sh:UInt32=0x419896
    rect(13,17,38,27,ink);rect(14,15,36,26,sh);rect(13,17,38,22,sh)
    rect(14,15,35,23,m);rect(16,14,31,2,hi);rect(13,17,2,19,hi)
    rect(17,18,30,17,ink);rect(19,20,26,13,0x26354f)
    rect(22,22,4,6,hi);rect(37,22,4,6,hi)
    rect(27,29,2,2,m);rect(35,29,2,2,m);rect(29,31,6,1,m)
    rect(20,29,4,2,0xf09271);rect(39,29,4,2,0xf09271)
    rect(37,36,4,2,sh);rect(43,36,2,2,0xffcb69)
    rect(26,41,12,4,sh);rect(28,42,6,3,m);rect(18,45,28,4,sh);rect(19,45,26,2,hi)
    rect(48,9,2,13,0xffce65);rect(43,14,12,2,0xffd66a);rect(46,12,6,6,0xffda6b);rect(48,13,2,4,0xfff8b4)
    rect(11,42,2,7,0xf79c77);rect(9,44,6,2,0xffdb94)
    try! bmp.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:path))
}
let base=CommandLine.arguments[1]
for n in [16,32,128,256,512] {
    makeIcon(n,base+"/icon_\(n)x\(n).png")
    makeIcon(n*2,base+"/icon_\(n)x\(n)@2x.png")
}
