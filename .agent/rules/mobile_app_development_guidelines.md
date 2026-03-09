# Linee Guida Tecniche per lo Sviluppo di Applicazioni Mobile Cross-Platform

## (iOS e Android) con Workflow di Sviluppo su Windows

## 1. Obiettivo del documento

Questo documento definisce lo stack tecnologico, i principi
architetturali e le regole operative che un agente AI deve seguire per
sviluppare applicazioni mobile moderne.

Le applicazioni devono: - funzionare su iOS e Android - essere
sviluppate interamente da ambiente Windows - non richiedere accesso a
macOS o Xcode durante il processo di sviluppo - seguire un approccio
Mobile‑First - supportare interfacce adaptive

Questo documento costituisce la base tecnica di riferimento per
qualsiasi richiesta di sviluppo applicativo.

------------------------------------------------------------------------

# 2. Principi architetturali fondamentali

## Cross‑Platform

L'applicazione deve utilizzare una codebase condivisa per iOS e Android.
Codice specifico per piattaforma deve essere introdotto solo quando
strettamente necessario.

## Mobile‑First

Il design dell'interfaccia deve essere progettato inizialmente per
smartphone verticali.

## Adaptive UI

L'interfaccia deve adattarsi automaticamente a: - dimensione dello
schermo - safe areas - notch / dynamic island - tastiera virtuale -
modalità dark/light

## Separazione delle responsabilità

  Livello        Responsabilità
  -------------- --------------------------------
  Presentation   UI e componenti visuali
  Application    logica applicativa lato client
  Domain         regole di business
  Data           accesso ai servizi backend

------------------------------------------------------------------------

# 3. Stack Tecnologico Ufficiale

## Frontend Mobile

React Native\
Expo\
TypeScript\
Expo Router

Motivazioni: - sviluppo cross-platform - alta produttività - ecosistema
stabile - piena compatibilità con sviluppo su Windows - supporto build
cloud per iOS

------------------------------------------------------------------------

## Librerie Core UI

### NativeWind

Permette uno stile simile a TailwindCSS in React Native.

Vantaggi: - velocità di sviluppo - design coerente - dark mode -
responsive layout

------------------------------------------------------------------------

## Navigazione

Expo Router

Caratteristiche: - routing basato su file system - architettura
scalabile - compatibilità con web

------------------------------------------------------------------------

## Gestione Stato e Dati

### Server State

TanStack Query

Funzioni: - fetch dati backend - caching - sincronizzazione - refetch
automatico

### Client State

Zustand

Utilizzato per: - stato globale - preferenze utente - session state

### Gestione Form

React Hook Form + Zod

Utilizzati per: - validazione dati - gestione form complessi - schema
validation tipizzata

------------------------------------------------------------------------

# 4. Backend e Database

## Backend Platform

Supabase

Servizi principali: - PostgreSQL - Auth - Storage - Realtime - Edge
Functions

------------------------------------------------------------------------

## Database

Database principale: PostgreSQL

Gestito tramite Supabase.

Include: - schema dati - foreign keys - indici - viste - funzioni SQL

------------------------------------------------------------------------

## Sicurezza

Implementare sicurezza tramite:

Row Level Security (RLS)

Le policy stabiliscono: - chi può leggere dati - chi può scrivere dati -
quali record sono accessibili

------------------------------------------------------------------------

# 5. Implementazione della Business Logic

## Frontend

Contiene solo: - logica UI - orchestrazione flussi utente - validazioni
lato client

## Database

Contiene: - regole dati - vincoli - policy sicurezza

## Edge Functions

Implementano: - workflow applicativi - integrazioni esterne - webhook -
logica server-side

------------------------------------------------------------------------

# 6. Hosting e Deployment

## Distribuzione Mobile

Expo Application Services (EAS)

Servizi: - EAS Build - EAS Submit - EAS Update

Distribuzione tramite: - Apple App Store - Google Play Store

------------------------------------------------------------------------

# 7. Hosting Web e Dashboard

Per portali web o dashboard amministrative utilizzare:

Vercel

Utilizzato per: - pannelli amministrativi - frontend web - landing
page - middleware web

------------------------------------------------------------------------

# 8. Workflow di Sviluppo (Windows Only)

Non è richiesto: - macOS - Xcode - iOS Simulator

## Debug rapido

Android Emulator

Utilizzato per: - debug UI - test flussi applicativi - test API

## Test iOS

iPhone fisico con: - Expo Go - Development Build

------------------------------------------------------------------------

# 9. Regole per l'agente AI

## Codice

-   utilizzare TypeScript
-   componenti riusabili
-   funzioni pure quando possibile

## Dipendenze

Verificare: - compatibilità Expo - compatibilità iOS e Android -
manutenzione attiva

## Struttura progetto

/app\
/features\
/components\
/services\
/store\
/utils

------------------------------------------------------------------------

# 10. Criteri di esclusione

Tecnologie da evitare: - dipendenze che richiedono macOS - dipendenze
che richiedono Xcode - simulatori iOS locali - librerie non compatibili
con Expo

------------------------------------------------------------------------

# 11. Sintesi Stack

## Mobile

React Native\
Expo\
TypeScript\
Expo Router\
NativeWind

## Stato e dati

TanStack Query\
Zustand\
React Hook Form\
Zod

## Backend

Supabase\
PostgreSQL\
Edge Functions

## Hosting Web

Vercel

## Build e distribuzione

EAS Build\
EAS Submit\
EAS Update

------------------------------------------------------------------------

# 12. Obiettivo finale

Una singola codebase consente di ottenere:

-   App iOS
-   App Android
-   eventuale Web App

Sviluppo interamente da ambiente Windows con infrastruttura moderna e
scalabile.
