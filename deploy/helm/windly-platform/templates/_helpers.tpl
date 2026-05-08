{{- define "windly.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "windly.fullname" -}}
{{- printf "%s-%s" .Release.Name (include "windly.name" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "windly.labels" -}}
app.kubernetes.io/name: {{ include "windly.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{- define "windly.serviceAccountName" -}}
{{- if .Values.serviceAccount.create -}}
{{ include "windly.fullname" . }}
{{- else -}}
default
{{- end -}}
{{- end -}}
