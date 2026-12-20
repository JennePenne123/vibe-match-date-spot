/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Section, Hr, Button,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'H!Outz'

interface SecurityAlertProps {
  status?: string
  lines?: string[]
  total?: number
  errorMessage?: string | null
  ranAt?: string
}

const SecurityAlertEmail = ({ status, lines = [], total, errorMessage, ranAt }: SecurityAlertProps) => {
  const failed = status === 'error'
  const count = total ?? lines.length
  return (
    <Html lang="de" dir="ltr">
      <Head />
      <Preview>
        {failed ? 'Die tägliche Zugriffsprüfung konnte nicht laufen' : `Zugriffsprüfung: ${count} Auffälligkeit(en)`}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>H!Outz</Heading>
          <Heading style={h1}>
            {failed ? 'Zugriffsprüfung fehlgeschlagen' : 'Zugriffsprüfung schlägt Alarm'}
          </Heading>
          <Text style={text}>
            {failed
              ? 'Die tägliche Prüfung, ob Fremde geschützte Daten sehen können, ist heute nicht durchgelaufen. Bis sie wieder läuft, werden neue Lücken nicht erkannt.'
              : 'Die tägliche Prüfung hat etwas gefunden, das für Fremde erreichbar ist und nicht auf der Liste der bewusst sichtbaren Bereiche steht.'}
          </Text>
          {ranAt && <Text style={meta}>Geprüft am {ranAt}</Text>}
          {failed && errorMessage && (
            <Section style={box}><Text style={item}>{errorMessage}</Text></Section>
          )}
          {lines.length > 0 && (
            <Section style={box}>
              {lines.map((line, i) => (
                <Text key={i} style={item}>• {line}</Text>
              ))}
              {count > lines.length && (
                <Text style={item}>… und {count - lines.length} weitere</Text>
              )}
            </Section>
          )}
          <Button style={button} href="https://hioutz.app/admin">Im Admin-Bereich ansehen</Button>
          <Hr style={hr} />
          <Text style={footer}>© {SITE_NAME} — automatische Sicherheitsmeldung an Admins</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: SecurityAlertEmail,
  subject: (data: Record<string, any>) =>
    data.status === 'error'
      ? 'H!Outz: Tägliche Zugriffsprüfung fehlgeschlagen'
      : `H!Outz: Zugriffsprüfung meldet ${data.total ?? 0} Auffälligkeit(en)`,
  displayName: 'Sicherheitswarnung (Zugriffsprüfung)',
  previewData: {
    status: 'alert',
    total: 1,
    lines: ['Der Datenbereich „api_usage_logs“ ist für jeden angemeldeten Nutzer lesbar.'],
    ranAt: '20.12.2026, 05:37',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Inter', Arial, sans-serif" }
const container = { padding: '40px 25px', maxWidth: '480px', margin: '0 auto' }
const logo = { fontSize: '28px', fontWeight: 'bold' as const, color: 'hsl(175, 84%, 32%)', margin: '0 0 30px', textAlign: 'center' as const }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#1a1a2e', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#55575d', margin: '0 0 12px', lineHeight: '1.6' }
const meta = { fontSize: '13px', color: '#888', margin: '0 0 16px' }
const box = { backgroundColor: '#fff7ed', borderLeft: '4px solid #F97316', padding: '12px 16px', margin: '0 0 24px', borderRadius: '0 8px 8px 0' }
const item = { fontSize: '14px', color: '#333', margin: '0 0 6px', lineHeight: '1.5' }
const button = { backgroundColor: 'hsl(175, 84%, 32%)', color: '#ffffff', fontSize: '15px', fontWeight: '600' as const, borderRadius: '12px', padding: '14px 28px', textDecoration: 'none', display: 'block' as const, textAlign: 'center' as const }
const hr = { borderColor: '#eaeaea', margin: '30px 0 15px' }
const footer = { fontSize: '12px', color: '#cccccc', margin: '0', textAlign: 'center' as const }
