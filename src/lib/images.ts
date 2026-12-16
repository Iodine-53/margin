import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export interface PickedImage {
  uri: string;
  aspectRatio: number;
  name?: string;
}

/**
 * Downscale on the web before storing: AsyncStorage on web is localStorage, and a
 * base64 camera photo would eat the whole 5 MB budget on its own.
 */
async function shrinkDataUrl(dataUrl: string, maxEdge: number, quality: number): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('Could not decode the image'));
    element.src = dataUrl;
  });

  const largest = Math.max(image.naturalWidth, image.naturalHeight);
  const scale = largest > maxEdge ? maxEdge / largest : 1;
  if (scale === 1 && dataUrl.length < 900_000) return dataUrl;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const shrunk = canvas.toDataURL('image/jpeg', quality);
  return shrunk.length < dataUrl.length ? shrunk : dataUrl;
}

/** Opens the photo library (file picker on the web) and returns a storable image. */
export async function pickImageFromLibrary(): Promise<PickedImage | null> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Photo access is off for Margin. Turn it on in system settings to add images.');
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    quality: 0.85,
    base64: Platform.OS === 'web',
  });

  if (result.canceled || !result.assets || result.assets.length === 0) return null;

  const asset = result.assets[0];
  const aspectRatio = asset.width && asset.height ? asset.width / asset.height : 4 / 3;

  if (Platform.OS === 'web') {
    if (!asset.base64) throw new Error('That file could not be read. Try a JPG or PNG.');
    const mimeType = asset.mimeType ?? 'image/jpeg';
    const dataUrl = `data:${mimeType};base64,${asset.base64}`;
    const uri = await shrinkDataUrl(dataUrl, 1400, 0.82).catch(() => dataUrl);
    return { uri, aspectRatio, name: asset.fileName ?? undefined };
  }

  return { uri: asset.uri, aspectRatio, name: asset.fileName ?? undefined };
}
