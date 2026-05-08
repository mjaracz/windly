{{- define "windsurf.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "windsurf.fullname" -}}
{{- printf "%s-%s" .Release.Name (include "windsurf.name" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "windsurf.labels" -}}
app.kubernetes.io/name: {{ include "windsurf.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{- define "windsurf.serviceAccountName" -}}
{{- if .Values.serviceAccount.create -}}
{{ include "windsurf.fullname" . }}
{{- else -}}
default
{{- end -}}
{{- end -}}
