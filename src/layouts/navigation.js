import { ChartColumn } from 'lucide-react'

export const NAVIGATION = [{
  group: 'Admisión',
  items: [{
    to: '/dashboard',
    label: 'Admisión Inteligente 360°',
    icon: ChartColumn,
  }],
}]

export const PAGES = NAVIGATION.flatMap((section) => section.items)
export const SWAGGER_URL = 'http://localhost:8080/swagger-ui.html'
