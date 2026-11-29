# A380X 气象雷达

在机长和副驾驶的导航显示器（ND）上叠加 MSFS 原生水平天气图像。可以独立安装，也可以与机场 ZOOM 搭配使用。

**插件版本**　0.3.0

## 兼容性

适用于 Microsoft Flight Simulator 2024，基于 FlyByWire A380X Development 构建 `a8682e4` 制作。机模更新后，建议先移出本插件，确认新版本兼容后再启用。

## 安装与卸载

1. 退出模拟器，在本页选择 **Code → Download ZIP** 并解压。
2. 将直接包含 `manifest.json`、`layout.json` 和 `html_ui` 的文件夹改名为 **`zz-eason-a380x-native-wx-probe`**，放进 MSFS 2024 实际加载的社区插件目录。使用 `Community2024` 的安装就放在该目录下。
3. 检查目录结构为 `社区插件目录/zz-eason-a380x-native-wx-probe/manifest.json`，然后启动游戏。两个插件可以各放一个文件夹。

卸载时退出模拟器，移走上述插件文件夹即可。

## 驾驶舱操作

1. 进入驾驶舱，待导航显示正常后，在要查看天气的一侧选择 **ARC** 或 **ROSE NAV**，使用 **HDG UP**。
2. 先选 **40 NM** 并按下 **WX**。测试时可在飞机前方设置明显降水，等待图像更新，再与晴天对照。
3. 选择 **TERR** 或取消 **WX** 可以退出天气图层。进入机场 ZOOM 时，导航屏切换到机场图。

已有用户在游戏内确认水平天气正常显示。降水回波的位置和强度精度尚未系统验证。垂直天气剖面、倾角和增益控制尚未实现，垂直显示区域可能仍会出现 **WXR INOP**。

配套插件见 [A380X 机场 ZOOM](https://github.com/PYZX159/a380x-airport-zoom)。
