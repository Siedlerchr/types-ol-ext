import Contour from 'ol-ext/source/Contour.js'
import StrokeImage from 'ol-ext/style/StrokeImage.js'
import element from 'ol-ext/util/element.js'
import Icon from 'ol/style/Icon.js'

new Contour()
new StrokeImage({ icon: new Icon({ src: 'stroke.png' }) })
const button: HTMLButtonElement = element.create('BUTTON')
void button
