window.easonInstallWx = function(DisplayComponent, FSComponent, Subject, ArraySubject, BingComponent, Vec2Math, Vec2Subject, NDComponent) {
/* Experimental native-weather display probe. No simulated radar returns.
 * Runs inside the pinned A380X ND bundle's closure to reuse its SDK.
 * This is not a certified/complete WXR implementation.
 */
var EasonNativeWxProbe = class extends DisplayComponent {
  constructor(props) {
    super(props);
    this.owner = props.owner;
    this.side = this.owner.props.side;
    this.bingRef = FSComponent.createRef();
    this.clipRef = FSComponent.createRef();
    this.imageWrapperRef = FSComponent.createRef();
    this.labelRef = FSComponent.createRef();
    this.wxrMode = Subject.create({ mode: EWeatherRadar.OFF, arcRadians: Math.PI });
    this.state = { overlay: 0, mapVisible: false, recomputing: false,
      pixelRadius: 498, rangeRadius: 40, bias: 242, bound: false,
      images: 0, lastImageAt: 0, lastError: '', status: 'OFF' };
    this.subscriptions = [];
    this.active = false;
    this.destroyed = false;
    this.imageHandler = null;
  }
  onAfterRender() {
    try { this.start(); } catch (error) { this.fail(error); }
  }
  start() {
    const sub = this.owner.props.bus.getSubscriber();
    const listen = (event, key) => this.subscriptions.push(sub.on(event).handle(value => { this.state[key] = value; }));
    listen('a380x_efis_cp_active_overlay', 'overlay'); // 1 = WX; 2 = TERR
    listen('set_show_map', 'mapVisible');
    listen('set_map_recomputing', 'recomputing');
    listen('set_map_pixel_radius', 'pixelRadius');
    listen('set_map_range_radius', 'rangeRadius');
    listen('set_map_center_y_bias', 'bias');
    this.bingRef.instance.sleep();
    this.timer = window.setInterval(() => this.tick(), 200);
    this.onDestroyHandler = () => this.destroy();
    window.addEventListener('OnDestroy', this.onDestroyHandler);
    if (!window.__EASON_A380X_WX_DIAGNOSTICS) window.__EASON_A380X_WX_DIAGNOSTICS = {};
    window.__EASON_A380X_WX_DIAGNOSTICS[this.side] = this.state;
    console.info('[Eason Native WX] v0.1.5 initialized, side=' + this.side);
    this.tick();
  }
  onBound(bing) {
    if (this.destroyed) return;
    this.state.bound = true;
    this.imageHandler = (uid, source) => {
      if (uid === bing.uid && typeof source === 'string' && source.length > 0) {
        this.state.images++;
        this.state.lastImageAt = Date.now();
      }
    };
    bing.mapListener.on('MapUpdated', this.imageHandler);
    console.info('[Eason Native WX] native map bound, side=' + this.side);
  }
  setActive(active) {
    this.clipRef.instance.style.display = active ? 'block' : 'none';
    if (active === this.active) return;
    this.active = active;
    this.wxrMode.set({ mode: active ? EWeatherRadar.HORIZONTAL : EWeatherRadar.OFF, arcRadians: Math.PI });
    if (active) this.bingRef.instance.wake();
    else this.bingRef.instance.sleep();
  }
  tick() {
    if (this.destroyed) return;
    try {
      this.update();
    } catch (error) {
      this.fail(error);
    }
  }
  fail(error) {
    this.state.lastError = String(error && error.message || error);
    this.state.status = 'ERROR';
    const clip = this.clipRef.getOrDefault();
    const label = this.labelRef.getOrDefault();
    if (clip) clip.style.display = 'none';
    if (label) label.textContent = 'WX TEST v0.1.5 | ERROR (see console)';
    console.warn('[Eason Native WX] disabled: ' + this.state.lastError);
    // Stop this probe only. Do not alter the original ND or flight systems.
    try { this.setActive(false); } catch (_) { /* shutdown best effort */ }
    window.clearInterval(this.timer);
  }
  update() {
    const mode = this.owner.currentPageMode.get();
    const oans = this.owner.showOans.get();
    let status = 'OFF';
    let permitted = false;
    if (oans) status = 'OANS';
    else if (this.state.overlay !== 1) status = this.state.overlay === 2 ? 'TERR' : 'OFF';
    else if (mode !== 2 && mode !== 3) status = 'ARC/ROSE NAV ONLY';
    else if (this.owner.isUsingTrackUpMode.get()) status = 'HDG UP ONLY';
    else if (!this.state.mapVisible || this.state.recomputing) status = 'WAIT NAV';
    else {
      const lat = this.owner.pposLatWord.get();
      const lon = this.owner.pposLonWord.get();
      const heading = this.owner.trueHeadingWord.get();
      const radius = Number(this.state.rangeRadius);
      const pixels = Number(this.state.pixelRadius);
      if (!lat.isNormalOperation() || !lon.isNormalOperation() || !heading.isNormalOperation()
          || !Number.isFinite(radius) || radius <= 0 || !Number.isFinite(pixels) || pixels <= 0) {
        status = 'WAIT NAV';
      } else {
        permitted = true;
        const clip = this.clipRef.instance.style;
        clip.left = (384 - pixels) + 'px';
        clip.top = (384 + Number(this.state.bias) - pixels) + 'px';
        clip.width = (2 * pixels) + 'px';
        clip.height = pixels + 'px';
        clip.borderRadius = pixels + 'px ' + pixels + 'px 0 0';
        this.imageWrapperRef.instance.style.width = (2 * pixels) + 'px';
        this.imageWrapperRef.instance.style.height = (2 * pixels) + 'px';
        // SDK horizontal weather is heading-up, not a north-up terrain map.
        this.bingRef.instance.setPositionRadius(new LatLong(lat.value, lon.value), radius * 1852);
        status = !this.state.bound ? 'WAIT BIND'
          : this.state.images === 0 ? 'BOUND / NO IMAGE'
          : Date.now() - this.state.lastImageAt > 15000 ? 'IMAGE STALE'
          : 'IMAGES ' + this.state.images;
      }
    }
    this.setActive(permitted);
    this.state.status = status;
    this.state.mode = mode;
    this.labelRef.instance.style.display = oans ? 'none' : 'block';
    this.labelRef.instance.textContent = 'WX TEST v0.1.5 | ' + status;
  }
  render() {
    return FSComponent.buildComponent(FSComponent.Fragment, null,
      FSComponent.buildComponent('div', {
        style: 'position:absolute;left:0;top:0;width:768px;height:768px;overflow:hidden;pointer-events:none;'
      }, FSComponent.buildComponent('div', {
        ref: this.clipRef,
        style: 'position:absolute;display:none;overflow:hidden;pointer-events:none;'
      }, FSComponent.buildComponent('div', {
        ref: this.imageWrapperRef,
        style: 'position:absolute;left:0;top:0;pointer-events:none;'
      }, FSComponent.buildComponent(BingComponent, {
        ref: this.bingRef,
        id: 'EASON_A380X_NATIVE_WX_' + this.side,
        mode: EBingMode.PLANE,
        reference: Subject.create(EBingReference.PLANE),
        resolution: Vec2Subject.create(Vec2Math.create(512, 512)),
        earthColors: ArraySubject.create([0, 0]),
        earthColorsElevationRange: Vec2Subject.create(Vec2Math.create(-10000, 30000)),
        skyColor: Subject.create(0),
        wxrMode: this.wxrMode,
        wxrColors: ArraySubject.create(Array.from(BingComponent.DEFAULT_WEATHER_COLORS)),
        onBoundCallback: bing => this.onBound(bing)
      })))),
      FSComponent.buildComponent('div', {
        ref: this.labelRef,
        style: 'position:absolute;left:220px;top:70px;z-index:2147483647;color:#00ffff;background:#000;font:13px monospace;pointer-events:none;'
      }, 'WX TEST v0.1.5 | STARTING')
    );
  }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    window.clearInterval(this.timer);
    if (this.onDestroyHandler) window.removeEventListener('OnDestroy', this.onDestroyHandler);
    for (const sub of this.subscriptions) if (sub && sub.destroy) sub.destroy();
    const bing = this.bingRef.getOrDefault();
    if (bing) {
      if (this.imageHandler && bing.mapListener) bing.mapListener.off('MapUpdated', this.imageHandler);
      bing.destroy();
    }
    super.destroy();
  }
};

// Keep the original display tree intact; insert only a background image and badge.
var easonOriginalNdRender = NDComponent.prototype.render;
NDComponent.prototype.render = function () {
  var original = easonOriginalNdRender.call(this);
  try {
    return FSComponent.buildComponent(FSComponent.Fragment, null,
      FSComponent.buildComponent(EasonNativeWxProbe, { owner: this }), original);
  } catch (error) {
    console.warn('[Eason Native WX] render skipped; original ND retained', error);
    return FSComponent.buildComponent(FSComponent.Fragment, null, original,
      FSComponent.buildComponent('div', {
        style: 'position:absolute;left:220px;top:70px;z-index:2147483647;color:cyan;background:black;font:16px monospace;pointer-events:none;'
      }, 'WX TEST v0.1.5 | ' + String(error && error.message || error)));
  }
};
if (typeof globalThis !== 'undefined' && globalThis.__EASON_WX_UNIT_TEST__) {
  globalThis.__EASON_WX_UNIT_TEST_CLASS__ = EasonNativeWxProbe;
}

};
