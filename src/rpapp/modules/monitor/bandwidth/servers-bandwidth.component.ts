import {Component, ViewEncapsulation} from '@angular/core';
import { CommonModule } from '@angular/common';
import {MatIconModule} from "@angular/material/icon";
import {RouterLink} from "@angular/router";
import {MatButtonModule} from "@angular/material/button";
import {CdkScrollable} from "@angular/cdk/overlay";

@Component({
  selector: 'app-servers-bandwidth',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
    imports: [CommonModule, MatIconModule, RouterLink, MatButtonModule, CdkScrollable],
  templateUrl: './servers-bandwidth.component.html',
  styleUrls: ['./servers-bandwidth.component.scss']
})
export class ServersBandwidthComponent {

    pageData = [


        {
            subdomain: 'audio-5',
            tags: ['stream', 'build-audio', 'audio', 'dj-tools'],
            links: [],
            datacenter: 'SLC',
            bandwidth: '660TB/m',
            mrtg_namespace: 'localhost_enp10s0f1np1',
        },
        {
            subdomain: 'server-7',
            tags: ['web', 'stream', 'audio', 'strapi'],
            links: [],
            datacenter: 'SLC',
            bandwidth: '660TB/m',
            mrtg_namespace: 'localhost_enp10s0f1np1',
        },
        {
            subdomain: 'server-10',
            tags: ['web', 'stream', 'audio-edge'],
            links: [],
            datacenter: 'EU',
            bandwidth: '3Gb/s',
            mrtg_namespace: '127.0.0.1_enp4s0f0',
        },
        {
            subdomain: 'server-11',
            tags: ['web', 'stream', 'audio-edge'],
            links: [],
            datacenter: 'EU',
            bandwidth: '500TB',
            mrtg_namespace: 'localhost_enp2s0f0',
        },
        {
            subdomain: 'server-12',
            tags: ['web', 'stream', 'audio-edge'],
            links: [],
            datacenter: 'EU',
            bandwidth: '2Gb/s',
            mrtg_namespace: 'localhost_enp1s0f0',
        },
        {
            subdomain: 'server-14',
            tags: ['web', 'stream', 'audio-edge'],
            links: [],
            datacenter: 'SEA',
            bandwidth: '100TB',
            mrtg_namespace: 'localhost_bond0',
        },
        {
            subdomain: 'server-20',
            tags: ['misc'],
            links: [],
            datacenter: 'SLC',
            bandwidth: '1Gb/s',
            mrtg_namespace: 'localhost_eno4',
        },
        {
            subdomain: 'server-30',
            tags: ['EDGE'],
            links: [],
            datacenter: 'DAL-2',
            bandwidth: '1PB@50Gb/s',
            mrtg_namespace: 'localhost_bond0',
        },
        {
            subdomain: 'ec2-api',
            tags: [],
            links: [],
            datacenter: ['us-west-2'],
            bandwidth: '',
            mrtg_namespace: 'localhost_ens5',
        },
        {
            subdomain: 'ec2-api-fallback',
            tags: [],
            links: [],
            datacenter: ['us-west-2'],
            bandwidth: '',
            mrtg_namespace: 'localhost_ens5',
        },

    ]


}
