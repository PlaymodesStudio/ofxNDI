//
// GL41 (Playmodes)
//
// Same conversion as GL3/yuv2rgba.frag, for apps that call ofDisableArbTex():
// the UYVY texture is a sampler2D read with texelFetch instead of a
// sampler2DRect.
//

#version 410

uniform sampler2D uyvyTex;
uniform int colormatrix; // 0 = BT.601, 1 = BT.709, 2 = BT.2020

in vec2 vTexCoord; // from vertex shader
out vec4 fragColor;

void main()
{
	// The UYVY texture is half the output width. The quad covers the whole
	// output, so the normalized coordinate times the output size is the
	// output pixel index.
	ivec2 srcSize = textureSize(uyvyTex, 0);
	int outX = int(vTexCoord.x * float(srcSize.x * 2));
	int outY = int(vTexCoord.y * float(srcSize.y));
	outX = clamp(outX, 0, srcSize.x * 2 - 1);
	outY = clamp(outY, 0, srcSize.y - 1);

	// Source UYVY pixel holds two output pixels
	vec4 uyvy = texelFetch(uyvyTex, ivec2(outX / 2, outY), 0);

	// Select Y0/Y1
	float Y = (outX % 2) == 0 ? uyvy.g : uyvy.a;

	// Y limited in [16/255, 235/255] convert to full range
	Y = (Y - 16.0/255.0) * (255.0/(235.0-16.0));

	// Chroma
	float U = uyvy.r;
	float V = uyvy.b;

	// U and V limited [16/255, 240/255]
	U = (U - 16.0/255.0) * (1.0 / ((240.0-16.0)/255.0));
	V = (V - 16.0/255.0) * (1.0 / ((240.0-16.0)/255.0));

	// Center chroma around 0
	U = U - 0.5;
	V = V - 0.5;

	// NDI docs:
	// SD  > BT.601
	// HD  > BT.709
	// UHD > BT.2020

	vec3 rgb;
	if (colormatrix == 0) {
		// BT.601
		rgb.r = Y + 1.40200 * V;
		rgb.g = Y - 0.34414 * U - 0.71414 * V;
		rgb.b = Y + 1.77200 * U;
	}
	else if (colormatrix == 1) {
		// BT.709
		rgb.r = Y + 1.5748 * V;
		rgb.g = Y - 0.1873 * U - 0.4681 * V;
		rgb.b = Y + 1.8556 * U;
	}
	else {
		// BT.2020
		rgb.r = Y + 1.47460 * V;
		rgb.g = Y - 0.16455 * U - 0.57135 * V;
		rgb.b = Y + 1.88140 * U;
	}

	fragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);

}
